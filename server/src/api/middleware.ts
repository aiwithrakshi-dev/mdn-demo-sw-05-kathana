/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import type { NextFunction, Request, Response } from "express";
import crypto from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { getDb, schema } from "../db/client";
import { sha256 } from "../lib/crypto";
import { CREDIT, type OrgRole, type PlatformRole } from "../../../shared/credits";

export const SESSION_COOKIE = "kt_session";
const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;

export interface AuthedRequest extends Request {
  requestId?: string;
  user?: {
    id: number;
    email: string;
    name: string;
    platformRole: PlatformRole;
    locale: string;
    theme: "dark" | "light";
  };
  orgId?: number;
  orgRole?: OrgRole | null;
}

export function apiError(
  res: Response,
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string>
) {
  return res.status(status).json({
    error: {
      code,
      message,
      ...(fields ? { fields } : {}),
    },
  });
}

export function attachStandardHeaders(req: AuthedRequest, res: Response, next: NextFunction) {
  req.requestId = crypto.randomBytes(6).toString("hex");
  res.setHeader("X-Request-Id", req.requestId);
  res.setHeader("X-Built-By", CREDIT.name);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
}

export function setSessionCookie(res: Response, req: Request, rawToken: string) {
  const proto = String(req.headers["x-forwarded-proto"] || req.protocol || "http");
  const isHttps = proto.includes("https") || String(req.headers.origin || "").startsWith("https://");
  res.cookie(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? "none" : "lax",
    path: "/",
    maxAge: SESSION_TTL_MS,
  });
}

export function clearSessionCookie(res: Response, req: Request) {
  const proto = String(req.headers["x-forwarded-proto"] || req.protocol || "http");
  const isHttps = proto.includes("https") || String(req.headers.origin || "").startsWith("https://");
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? "none" : "lax",
    path: "/",
  });
}

export async function loadSession(req: AuthedRequest, _res: Response, next: NextFunction) {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE];
    if (!rawToken || typeof rawToken !== "string") return next();

    const db = getDb();
    const tokenHash = sha256(rawToken);
    const [session] = await db
      .select()
      .from(schema.sessions)
      .where(and(eq(schema.sessions.tokenHash, tokenHash), gt(schema.sessions.expiresAt, new Date())));

    if (!session) return next();

    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, session.userId));
    if (!user) return next();

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      platformRole: user.platformRole,
      locale: user.locale,
      theme: user.theme,
    };

    // Resolve active org & role
    const userMemberships = await db
      .select()
      .from(schema.memberships)
      .where(and(eq(schema.memberships.userId, user.id), eq(schema.memberships.status, "active")));

    const chosen =
      (session.orgId ? userMemberships.find((m) => m.orgId === session.orgId) : null) || userMemberships[0];

    if (chosen) {
      req.orgId = chosen.orgId;
      req.orgRole = chosen.role;
    } else if (user.platformRole === "admin") {
      // Platform admin can inspect first org context if needed
      const [firstOrg] = await db.select().from(schema.organizations).limit(1);
      req.orgId = session.orgId || firstOrg?.id;
      req.orgRole = null;
    }

    // Sliding renewal if < 7 days left
    if (session.expiresAt.getTime() - Date.now() < SESSION_TTL_MS / 2) {
      await db
        .update(schema.sessions)
        .set({ expiresAt: new Date(Date.now() + SESSION_TTL_MS) })
        .where(eq(schema.sessions.id, session.id));
    }

    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return apiError(res, 401, "UNAUTHORIZED", "Please sign in to continue.");
  }
  next();
}

export function requireOrg(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return apiError(res, 401, "UNAUTHORIZED", "Please sign in to continue.");
  }
  if (!req.orgId) {
    return apiError(res, 403, "NO_WORKSPACE", "No active workspace selected.");
  }
  next();
}

export function requireRole(allowed: OrgRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user) return apiError(res, 401, "UNAUTHORIZED", "Please sign in to continue.");
    if (!req.orgId || !req.orgRole) {
      return apiError(res, 403, "FORBIDDEN", "This action requires workspace membership.");
    }
    if (!allowed.includes(req.orgRole)) {
      return apiError(
        res,
        403,
        "FORBIDDEN",
        `Your role (${req.orgRole.replace("_", " ")}) does not have permission for this action.`
      );
    }
    next();
  };
}

export function requirePlatformAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) return apiError(res, 401, "UNAUTHORIZED", "Please sign in to continue.");
  if (req.user.platformRole !== "admin") {
    return apiError(res, 403, "ADMIN_ONLY", "Platform admin access is required.");
  }
  next();
}

export async function writeAudit(params: {
  orgId?: number | null;
  userId?: number | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: Record<string, unknown>;
}) {
  try {
    const db = getDb();
    await db.insert(schema.auditLog).values({
      orgId: params.orgId ?? null,
      userId: params.userId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId != null ? String(params.entityId) : null,
      details: params.details ?? {},
    });
  } catch {
    // Non-blocking audit log fallback
  }
}

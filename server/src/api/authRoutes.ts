/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import { Router } from "express";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "../db/client";
import {
  generateToken,
  hashPassword,
  sha256,
  validatePasswordStrength,
  verifyPassword,
} from "../lib/crypto";
import {
  apiError,
  clearSessionCookie,
  requireAuth,
  SESSION_COOKIE,
  setSessionCookie,
  writeAudit,
  type AuthedRequest,
} from "./middleware";
import { LoginSchema, SignupSchema } from "../../../shared/schemas";
import { CREDIT } from "../../../shared/credits";

export const authRouter = Router();

const DEMO_MODE = process.env.DEMO_MODE !== "false";

authRouter.post("/login", async (req: AuthedRequest, res) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    return apiError(res, 400, "VALIDATION_ERROR", "Check your email and password.");
  }

  const db = getDb();
  const email = parsed.data.email.trim().toLowerCase();
  const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email));

  if (!user) {
    return apiError(res, 401, "INVALID_CREDENTIALS", "Incorrect email or password.");
  }

  if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
    const mins = Math.ceil((new Date(user.lockedUntil).getTime() - Date.now()) / 60000);
    return apiError(
      res,
      429,
      "ACCOUNT_LOCKED",
      `Too many failed attempts. Account is locked for ${mins} more minute${mins === 1 ? "" : "s"}.`
    );
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    const nextFailed = user.failedLogins + 1;
    const lockedUntil = nextFailed >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
    await db
      .update(schema.users)
      .set({ failedLogins: nextFailed, lockedUntil })
      .where(eq(schema.users.id, user.id));
    await writeAudit({ userId: user.id, action: "auth.login_failed", entityType: "user", entityId: user.id, details: { attempts: nextFailed } });
    if (lockedUntil) {
      return apiError(res, 429, "ACCOUNT_LOCKED", "Account locked for 15 minutes after 5 failed sign-in attempts.");
    }
    return apiError(res, 401, "INVALID_CREDENTIALS", "Incorrect email or password.");
  }

  // Success: reset failed counter & create session
  await db
    .update(schema.users)
    .set({ failedLogins: 0, lockedUntil: null })
    .where(eq(schema.users.id, user.id));

  const userMemberships = await db
    .select()
    .from(schema.memberships)
    .where(and(eq(schema.memberships.userId, user.id), eq(schema.memberships.status, "active")));
  const defaultOrgId = userMemberships[0]?.orgId ?? null;

  const rawToken = generateToken(32);
  await db.insert(schema.sessions).values({
    userId: user.id,
    orgId: defaultOrgId,
    tokenHash: sha256(rawToken),
    expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    ip: req.ip || "unknown",
  });

  setSessionCookie(res, req, rawToken);
  await writeAudit({ orgId: defaultOrgId, userId: user.id, action: "auth.login", entityType: "user", entityId: user.id });

  return res.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      platformRole: user.platformRole,
      theme: user.theme,
    },
    orgId: defaultOrgId,
    role: userMemberships[0]?.role ?? null,
  });
});

authRouter.post("/signup", async (req: AuthedRequest, res) => {
  const parsed = SignupSchema.safeParse(req.body);
  if (!parsed.success) {
    return apiError(res, 400, "VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid signup details.");
  }

  const strengthErr = validatePasswordStrength(parsed.data.password);
  if (strengthErr) {
    return apiError(res, 400, "WEAK_PASSWORD", strengthErr);
  }

  const db = getDb();
  const email = parsed.data.email.trim().toLowerCase();
  const [existing] = await db.select().from(schema.users).where(eq(schema.users.email, email));
  if (existing) {
    return apiError(res, 409, "EMAIL_EXISTS", "An account with that email already exists.");
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const [userRes] = await db.insert(schema.users).values({
    email,
    name: parsed.data.name.trim(),
    passwordHash,
    platformRole: "user",
    locale: "en",
    theme: "dark",
  });
  const userId = Number(userRes.insertId);

  const slug = parsed.data.orgName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") + "-" + userId;

  const [orgRes] = await db.insert(schema.organizations).values({
    kind: parsed.data.orgKind,
    name: parsed.data.orgName.trim(),
    slug,
    languages: ["en", "hi"],
    watermarkOn: true,
    creditsUsed: 0,
    creditsLimit: 250,
    isDemo: false,
    onboardingComplete: false,
  });
  const orgId = Number(orgRes.insertId);

  await db.insert(schema.memberships).values({
    orgId,
    userId,
    role: "owner",
    status: "active",
  });

  await db.insert(schema.integrations).values([
    { orgId, kind: "meta_ads", status: "connected", simulated: true, settings: {} },
    { orgId, kind: "presenter_provider", status: "connected", simulated: true, settings: {} },
    { orgId, kind: "voice_provider", status: "connected", simulated: true, settings: {} },
    { orgId, kind: "email", status: "connected", simulated: true, settings: {} },
  ]);

  const rawToken = generateToken(32);
  await db.insert(schema.sessions).values({
    userId,
    orgId,
    tokenHash: sha256(rawToken),
    expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    ip: req.ip || "unknown",
  });

  setSessionCookie(res, req, rawToken);
  await writeAudit({ orgId, userId, action: "auth.signup", entityType: "organization", entityId: orgId });

  return res.status(201).json({
    user: { id: userId, email, name: parsed.data.name.trim(), platformRole: "user", theme: "dark" },
    orgId,
    role: "owner",
    onboardingComplete: false,
  });
});

authRouter.post("/logout", async (req: AuthedRequest, res) => {
  const rawToken = req.cookies?.[SESSION_COOKIE];
  if (rawToken) {
    const db = getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, sha256(rawToken)));
  }
  clearSessionCookie(res, req);
  return res.json({ ok: true });
});

authRouter.get("/me", async (req: AuthedRequest, res) => {
  if (!req.user) {
    return res.json({ authenticated: false, demoMode: DEMO_MODE });
  }
  const db = getDb();
  const userMemberships = await db
    .select()
    .from(schema.memberships)
    .where(and(eq(schema.memberships.userId, req.user.id), eq(schema.memberships.status, "active")));

  const orgs = [];
  for (const m of userMemberships) {
    const [o] = await db.select().from(schema.organizations).where(eq(schema.organizations.id, m.orgId));
    if (o) orgs.push({ ...o, role: m.role });
  }

  const currentOrg = orgs.find((o) => o.id === req.orgId) || orgs[0] || null;

  return res.json({
    authenticated: true,
    demoMode: DEMO_MODE,
    user: req.user,
    org: currentOrg,
    role: req.orgRole,
    organizations: orgs,
  });
});

authRouter.post("/switch-org", requireAuth, async (req: AuthedRequest, res) => {
  const targetOrgId = Number(req.body?.orgId);
  const db = getDb();
  const [membership] = await db
    .select()
    .from(schema.memberships)
    .where(and(eq(schema.memberships.userId, req.user!.id), eq(schema.memberships.orgId, targetOrgId)));

  if (!membership && req.user!.platformRole !== "admin") {
    return apiError(res, 403, "FORBIDDEN", "You do not belong to that workspace.");
  }

  const rawToken = req.cookies?.[SESSION_COOKIE];
  if (rawToken) {
    await db
      .update(schema.sessions)
      .set({ orgId: targetOrgId })
      .where(eq(schema.sessions.tokenHash, sha256(rawToken)));
  }
  return res.json({ ok: true, orgId: targetOrgId });
});

authRouter.post("/forgot-password", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!email) return apiError(res, 400, "VALIDATION_ERROR", "Enter your email address.");

  const db = getDb();
  const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email));
  let demoResetPath: string | null = null;

  if (user) {
    const rawToken = generateToken(24);
    await db.insert(schema.passwordResets).values({
      userId: user.id,
      tokenHash: sha256(rawToken),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });
    const resetPath = `/reset-password/${rawToken}`;
    await db.insert(schema.outbox).values({
      toEmail: email,
      subject: "Reset your Kathana password",
      body: `Use this single-use link within 30 minutes: ${resetPath}\n\n${CREDIT.line} (${CREDIT.url})`,
      kind: "password_reset",
    });
    if (DEMO_MODE) demoResetPath = resetPath;
  }

  return res.json({
    ok: true,
    message: "If an account exists for that email, a reset link has been queued.",
    ...(demoResetPath ? { demoResetLink: demoResetPath, demoNotice: "Demo mode: this link would be emailed." } : {}),
  });
});

authRouter.post("/reset-password", async (req, res) => {
  const token = String(req.body?.token || "");
  const newPassword = String(req.body?.password || "");
  const err = validatePasswordStrength(newPassword);
  if (err) return apiError(res, 400, "WEAK_PASSWORD", err);

  const db = getDb();
  const [record] = await db
    .select()
    .from(schema.passwordResets)
    .where(
      and(
        eq(schema.passwordResets.tokenHash, sha256(token)),
        gt(schema.passwordResets.expiresAt, new Date()),
        isNull(schema.passwordResets.usedAt)
      )
    );

  if (!record) {
    return apiError(res, 400, "INVALID_TOKEN", "This reset link is invalid or has expired.");
  }

  const hash = await hashPassword(newPassword);
  await db
    .update(schema.users)
    .set({ passwordHash: hash, failedLogins: 0, lockedUntil: null })
    .where(eq(schema.users.id, record.userId));
  await db
    .update(schema.passwordResets)
    .set({ usedAt: new Date() })
    .where(eq(schema.passwordResets.id, record.id));

  return res.json({ ok: true, message: "Password updated. You can now sign in." });
});

authRouter.post("/accept-invite", async (req: AuthedRequest, res) => {
  const token = String(req.body?.token || "");
  const name = String(req.body?.name || "").trim();
  const password = String(req.body?.password || "");

  const db = getDb();
  const [invite] = await db
    .select()
    .from(schema.invites)
    .where(
      and(
        eq(schema.invites.tokenHash, sha256(token)),
        gt(schema.invites.expiresAt, new Date()),
        isNull(schema.invites.usedAt)
      )
    );

  if (!invite) {
    return apiError(res, 400, "INVALID_INVITE", "This invite link is invalid or has expired.");
  }

  let [user] = await db.select().from(schema.users).where(eq(schema.users.email, invite.email));
  if (!user) {
    const err = validatePasswordStrength(password);
    if (err) return apiError(res, 400, "WEAK_PASSWORD", err);
    const [uRes] = await db.insert(schema.users).values({
      email: invite.email,
      name: name || invite.email.split("@")[0],
      passwordHash: await hashPassword(password),
      platformRole: "user",
      locale: "en",
      theme: "dark",
    });
    const [created] = await db.select().from(schema.users).where(eq(schema.users.id, Number(uRes.insertId)));
    user = created;
  }

  await db
    .insert(schema.memberships)
    .values({ orgId: invite.orgId, userId: user.id, role: invite.role, status: "active" })
    .onDuplicateKeyUpdate({ set: { role: invite.role, status: "active" } });

  await db.update(schema.invites).set({ usedAt: new Date() }).where(eq(schema.invites.id, invite.id));

  const rawToken = generateToken(32);
  await db.insert(schema.sessions).values({
    userId: user.id,
    orgId: invite.orgId,
    tokenHash: sha256(rawToken),
    expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    ip: req.ip || "unknown",
  });
  setSessionCookie(res, req, rawToken);

  return res.json({ ok: true, orgId: invite.orgId, role: invite.role });
});

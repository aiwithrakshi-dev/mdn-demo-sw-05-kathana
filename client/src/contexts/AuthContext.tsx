/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import type { OrgRole, PlatformRole } from "../../../shared/credits";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  platformRole: PlatformRole;
  theme: "dark" | "light";
}

export interface AuthOrg {
  id: number;
  kind: "agency" | "brand";
  name: string;
  slug: string;
  namingConvention: string;
  languages: string[];
  watermarkOn: boolean;
  creditsUsed: number;
  creditsLimit: number;
  isDemo: boolean;
  onboardingComplete: boolean;
  role?: OrgRole;
}

interface AuthContextValue {
  loading: boolean;
  authenticated: boolean;
  demoMode: boolean;
  user: AuthUser | null;
  org: AuthOrg | null;
  role: OrgRole | null;
  organizations: AuthOrg[];
  theme: "dark" | "light";
  toggleTheme: () => void;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: { name: string; email: string; password: string; orgName: string; orgKind: "agency" | "brand" }) => Promise<void>;
  logout: () => Promise<void>;
  switchOrg: (orgId: number) => Promise<void>;
  can: (roles: OrgRole[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [demoMode, setDemoMode] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [org, setOrg] = useState<AuthOrg | null>(null);
  const [role, setRole] = useState<OrgRole | null>(null);
  const [organizations, setOrganizations] = useState<AuthOrg[]>([]);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("kt_theme") : null;
    return saved === "light" ? "light" : "dark";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
    } else {
      root.classList.add("light");
      root.classList.remove("dark");
    }
    root.dataset.theme = theme;
    localStorage.setItem("kt_theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await apiFetch("/auth/me");
      setDemoMode(data.demoMode ?? true);
      if (data.authenticated) {
        setAuthenticated(true);
        setUser(data.user);
        setOrg(data.org || null);
        setRole(data.role || null);
        setOrganizations(data.organizations || []);
      } else {
        setAuthenticated(false);
        setUser(null);
        setOrg(null);
        setRole(null);
        setOrganizations([]);
      }
    } catch {
      setAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      await apiFetch("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      await refresh();
    },
    [refresh]
  );

  const signup = useCallback(
    async (payload: { name: string; email: string; password: string; orgName: string; orgKind: "agency" | "brand" }) => {
      await apiFetch("/auth/signup", { method: "POST", body: JSON.stringify(payload) });
      await refresh();
    },
    [refresh]
  );

  const logout = useCallback(async () => {
    await apiFetch("/auth/logout", { method: "POST" });
    await refresh();
  }, [refresh]);

  const switchOrg = useCallback(
    async (orgId: number) => {
      await apiFetch("/auth/switch-org", { method: "POST", body: JSON.stringify({ orgId }) });
      await refresh();
    },
    [refresh]
  );

  const can = useCallback(
    (roles: OrgRole[]) => {
      if (!role) return false;
      return roles.includes(role);
    },
    [role]
  );

  return (
    <AuthContext.Provider
      value={{
        loading,
        authenticated,
        demoMode,
        user,
        org,
        role,
        organizations,
        theme,
        toggleTheme,
        refresh,
        login,
        signup,
        logout,
        switchOrg,
        can,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Command,
  FileText,
  Film,
  FolderKanban,
  Info,
  Layers,
  LayoutDashboard,
  LogOut,
  Mic,
  Moon,
  Package,
  Palette,
  PlaySquare,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Sun,
  UserCheck,
  X,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { Credit } from "./KathanaUI";
import { APP_NAME } from "../../../shared/credits";

const PRIMARY_NAV = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/brands", label: "Brands", icon: Palette },
  { to: "/app/products", label: "Products", icon: Package },
  { to: "/app/scripts", label: "Scripts", icon: FileText },
  { to: "/app/editor/1", label: "Editor", icon: SlidersHorizontal },
  { to: "/app/renders", label: "Renders", icon: PlaySquare },
  { to: "/app/batches", label: "Batches", icon: FolderKanban },
  { to: "/app/results", label: "Results", icon: BarChart3 },
];

const SECONDARY_NAV = [
  { to: "/app/presenters", label: "Presenters", icon: UserCheck },
  { to: "/app/voices", label: "Voices", icon: Mic },
  { to: "/app/templates", label: "Templates", icon: Layers },
  { to: "/app/activity", label: "Activity", icon: Activity },
  { to: "/app/settings", label: "Settings", icon: Settings },
  { to: "/app/design-system", label: "Design system", icon: Film },
  { to: "/app/about", label: "About & Credits", icon: Info },
];

export default function AppShell({ children, fullBleed = false }: { children: React.ReactNode; fullBleed?: boolean }) {
  const { user, org, role, organizations, theme, toggleTheme, logout, switchOrg } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [demoBannerVisible, setDemoBannerVisible] = useState(true);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setMobileMoreOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const allNavItems = [
    ...PRIMARY_NAV,
    ...SECONDARY_NAV,
    ...(user?.platformRole === "admin" ? [{ to: "/admin", label: "Platform Admin", icon: Shield }] : []),
  ];

  const filteredCmd = allNavItems.filter((item) =>
    item.label.toLowerCase().includes(cmdQuery.trim().toLowerCase())
  );

  const isActive = (to: string) => {
    if (to === "/app") return location.pathname === "/app";
    if (to.startsWith("/app/editor")) return location.pathname.startsWith("/app/editor");
    return location.pathname === to || location.pathname.startsWith(to + "/");
  };

  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[var(--surface)] border-r border-[var(--line)] transition-all duration-200 ${
          collapsed ? "w-[72px]" : "w-[248px]"
        }`}
        aria-label="Primary navigation"
      >
        {/* Logo Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-[var(--line)]">
          <Link to="/app" className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-[6px] bg-[var(--primary)] text-[var(--on-primary)] font-display font-bold text-sm flex items-center justify-center shrink-0">
              ಕ
            </span>
            {!collapsed && <span className="font-display font-bold text-[18px] tracking-tight truncate">{APP_NAME}</span>}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="w-7 h-7 rounded-[6px] hover:bg-[var(--surface-2)] flex items-center justify-center text-[var(--ink-2)]"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" strokeWidth={1.5} /> : <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto p-3 flex flex-col gap-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-2.5 h-10 px-3 rounded-[10px] type-body-sm font-medium transition-colors ${
                  active
                    ? "bg-[var(--surface-2)] text-[var(--primary)] border border-[var(--line)]"
                    : "text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)]/60"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}

          <div className="my-2 h-px bg-[var(--line)]" />

          {SECONDARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-2.5 h-9 px-3 rounded-[10px] type-body-sm transition-colors ${
                  active
                    ? "bg-[var(--surface-2)] text-[var(--primary)]"
                    : "text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)]/60"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}

          {user?.platformRole === "admin" && (
            <>
              <div className="my-2 h-px bg-[var(--line)]" />
              <Link
                to="/admin"
                className={`flex items-center gap-2.5 h-9 px-3 rounded-[10px] type-body-sm font-semibold transition-colors ${
                  location.pathname.startsWith("/admin")
                    ? "bg-[var(--primary)] text-[var(--on-primary)]"
                    : "text-[var(--primary)] hover:bg-[var(--surface-2)]"
                }`}
              >
                <Shield className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                {!collapsed && <span>Platform Admin</span>}
              </Link>
            </>
          )}
        </nav>

        {/* Sidebar Foot Credit (Section 14.3) */}
        <div className="p-3 border-t border-[var(--line)]">
          <Credit compact={collapsed} />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-16 lg:pb-0">
        {/* Top Bar */}
        <header className="h-14 shrink-0 bg-[var(--surface)] border-b border-[var(--line)] px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/app" className="lg:hidden flex items-center gap-2">
              <span className="w-7 h-7 rounded-[6px] bg-[var(--primary)] text-[var(--on-primary)] font-display font-bold text-sm flex items-center justify-center">
                ಕ
              </span>
              <span className="font-display font-bold text-base">{APP_NAME}</span>
            </Link>

            {org && (
              <div className="flex items-center gap-2 min-w-0">
                {organizations.length > 1 ? (
                  <select
                    aria-label="Switch workspace"
                    value={org.id}
                    onChange={(e) => void switchOrg(Number(e.target.value))}
                    className="h-8 px-2.5 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-label text-[var(--ink)] max-w-[200px]"
                  >
                    {organizations.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="type-label text-[var(--ink)] truncate max-w-[180px] sm:max-w-none">{org.name}</span>
                )}
                {role && (
                  <span className="hidden sm:inline-block px-2 py-0.5 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-timecode text-[var(--ink-2)]">
                    {role.replace("_", " ")}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Command Menu Trigger */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden md:inline-flex items-center gap-2 h-8 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)] type-body-sm text-[var(--ink-2)] hover:text-[var(--ink)]"
            >
              <Search className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Jump to...</span>
              <kbd className="type-timecode px-1.5 py-0.5 rounded bg-[var(--surface)] border border-[var(--line)] text-[10px]">
                ⌘K
              </kbd>
            </button>

            {/* Demo Plan Credits Meter (No billing) */}
            {org && (
              <div
                className="hidden sm:flex items-center gap-2 h-8 px-3 rounded-[6px] bg-[var(--surface-2)] border border-[var(--line)]"
                title="Demo plan, no billing"
              >
                <span className="type-timecode text-[var(--primary)]">
                  {org.creditsUsed}/{org.creditsLimit}
                </span>
                <span className="type-label text-[var(--ink-2)]">Demo plan, no billing</span>
              </div>
            )}

            <Link
              to="/app/activity"
              aria-label="Notifications and activity"
              className="w-8 h-8 rounded-[6px] hover:bg-[var(--surface-2)] flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)]"
            >
              <Bell className="w-4 h-4" strokeWidth={1.5} />
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="w-8 h-8 rounded-[6px] hover:bg-[var(--surface-2)] flex items-center justify-center text-[var(--ink-2)] hover:text-[var(--ink)]"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" strokeWidth={1.5} /> : <Moon className="w-4 h-4" strokeWidth={1.5} />}
            </button>

            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate("/login");
              }}
              aria-label="Sign out"
              title={`Sign out (${user?.email})`}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[6px] hover:bg-[var(--surface-2)] text-[var(--ink-2)] hover:text-[var(--ink)] type-label"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        {/* Dismissible Demo Banner */}
        {org?.isDemo && demoBannerVisible && (
          <div className="bg-[var(--surface-2)] border-b border-[var(--line)] px-4 lg:px-6 py-2 flex items-center justify-between gap-3">
            <p className="type-body-sm text-[var(--ink-2)]">
              <strong className="text-[var(--ink)]">Demo workspace:</strong> seeded with fictional Indian D2C brands and simulated Meta sync.{" "}
              <Link to="/app/settings" className="text-[var(--primary)] underline">
                Reset demo data
              </Link>
            </p>
            <button
              type="button"
              onClick={() => setDemoBannerVisible(false)}
              aria-label="Dismiss demo banner"
              className="p-1 text-[var(--ink-2)] hover:text-[var(--ink)]"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        )}

        {/* Main View */}
        <main className={fullBleed ? "flex-1 min-h-0 flex flex-col" : "flex-1 w-full max-w-[1440px] mx-auto px-4 lg:px-6 py-6"}>
          {children}
          {!fullBleed && (
            <div className="lg:hidden mt-8 pt-4 border-t border-[var(--line)]">
              <Credit />
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-[var(--surface)] border-t border-[var(--line)] flex items-center justify-around px-2 z-40"
        aria-label="Mobile navigation"
      >
        {[
          { to: "/app", label: "Home", icon: LayoutDashboard },
          { to: "/app/scripts", label: "Scripts", icon: FileText },
          { to: "/app/renders", label: "Renders", icon: PlaySquare },
          { to: "/app/results", label: "Results", icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] gap-0.5 ${
                active ? "text-[var(--primary)]" : "text-[var(--ink-2)]"
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={1.5} />
              <span className="text-[11px] font-medium">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          className="flex flex-col items-center justify-center min-w-[44px] min-h-[44px] gap-0.5 text-[var(--ink-2)]"
        >
          <Command className="w-5 h-5" strokeWidth={1.5} />
          <span className="text-[11px] font-medium">More</span>
        </button>
      </nav>

      {/* Mobile "More" Sheet (includes MyDesignNexus credit per Section 14.3) */}
      {mobileMoreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 flex items-end" onClick={() => setMobileMoreOpen(false)}>
          <div
            className="w-full bg-[var(--surface)] border-t border-[var(--line)] rounded-t-[16px] p-5 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="type-h3">Studio navigation</h2>
              <button type="button" onClick={() => setMobileMoreOpen(false)} aria-label="Close menu" className="p-2">
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {allNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMoreOpen(false)}
                    className="flex items-center gap-2 p-3 rounded-[10px] bg-[var(--surface-2)] type-body-sm"
                  >
                    <Icon className="w-4 h-4 text-[var(--primary)]" strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
            <div className="mt-5 pt-4 border-t border-[var(--line)]">
              <Credit />
            </div>
          </div>
        </div>
      )}

      {/* Command Menu (Ctrl/Cmd + K) */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center pt-24 px-4" onClick={() => setCmdOpen(false)}>
          <div
            className="w-full max-w-[480px] bg-[var(--surface)] border border-[var(--line)] rounded-[16px] shadow-[var(--shadow-2)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3 border-b border-[var(--line)] flex items-center gap-2">
              <Search className="w-4 h-4 text-[var(--ink-2)]" strokeWidth={1.5} />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to a studio screen..."
                className="flex-1 bg-transparent outline-none type-body text-[var(--ink)]"
              />
              <button type="button" onClick={() => setCmdOpen(false)} className="type-timecode text-[var(--ink-2)]">
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 flex flex-col gap-1">
              {filteredCmd.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      navigate(item.to);
                      setCmdOpen(false);
                      setCmdQuery("");
                    }}
                    className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-[10px] hover:bg-[var(--surface-2)] text-left type-body-sm"
                  >
                    <Icon className="w-4 h-4 text-[var(--primary)]" strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

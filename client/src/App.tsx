/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React, { lazy, Suspense } from "react";
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import AppShell from "./components/AppShell";
import { LoginPage, SignupPage, ForgotPasswordPage, ResetPasswordPage, InviteAcceptPage, OnboardingPage } from "./pages/AuthPages";
import { ClientReviewPage, DemoStoreIndexPage, LegalPage } from "./pages/PublicPages";
import { BrandsListPage, BrandDetailPage } from "./pages/BrandsPages";
import { ProductsListPage, ProductDetailPage } from "./pages/ProductsPages";
import { ScriptsListPage, ScriptDetailPage } from "./pages/ScriptsPages";
import { BatchesListPage, BatchDetailPage } from "./pages/BatchesPages";
import { PresentersPage, VoicesPage, TemplatesPage } from "./pages/PresentersVoicesTemplatesPages";
import { SettingsPage, ActivityPage, DesignSystemPage } from "./pages/SettingsActivityDesignPages";

const LandingPage = lazy(() => import("./pages/LandingPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const EditorPage = lazy(() => import("./pages/EditorPage"));
const RendersPage = lazy(() => import("./pages/RendersPage"));
const ResultsPage = lazy(() => import("./pages/ResultsPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center type-body-sm text-[var(--ink-2)]">
      Loading studio...
    </div>
  );
}

function RequireAuth({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { loading, authenticated, user } = useAuth();
  if (loading) return <PageLoader />;
  if (!authenticated) return <Navigate to="/login" replace />;
  if (adminOnly && user?.platformRole !== "admin") return <Navigate to="/app" replace />;
  return <>{children}</>;
}

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)] flex flex-col items-center justify-center p-6 text-center gap-4">
      <div className="type-timecode text-[var(--primary)]">404 · REEL NOT FOUND</div>
      <h1 className="type-h1">This route does not exist</h1>
      <Link to="/" className="h-10 px-5 rounded-[10px] bg-[var(--primary)] text-[var(--on-primary)] type-label inline-flex items-center">
        Return to Kathana
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            <Route path="/invite/:token" element={<InviteAcceptPage />} />
            <Route path="/review/:token" element={<ClientReviewPage />} />
            <Route path="/demo-store" element={<DemoStoreIndexPage />} />
            <Route path="/privacy" element={<LegalPage kind="privacy" />} />
            <Route path="/terms" element={<LegalPage kind="terms" />} />

            <Route
              path="/app/onboarding"
              element={
                <RequireAuth>
                  <OnboardingPage />
                </RequireAuth>
              }
            />

            <Route
              path="/app"
              element={
                <RequireAuth>
                  <AppShell>
                    <Outlet />
                  </AppShell>
                </RequireAuth>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="brands" element={<BrandsListPage />} />
              <Route path="brands/:id" element={<BrandDetailPage />} />
              <Route path="products" element={<ProductsListPage />} />
              <Route path="products/:id" element={<ProductDetailPage />} />
              <Route path="scripts" element={<ScriptsListPage />} />
              <Route path="scripts/:id" element={<ScriptDetailPage />} />
              <Route path="editor/:timelineId" element={<EditorPage />} />
              <Route path="renders" element={<RendersPage />} />
              <Route path="batches" element={<BatchesListPage />} />
              <Route path="batches/:id" element={<BatchDetailPage />} />
              <Route path="presenters" element={<PresentersPage />} />
              <Route path="voices" element={<VoicesPage />} />
              <Route path="templates" element={<TemplatesPage />} />
              <Route path="results" element={<ResultsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="activity" element={<ActivityPage />} />
              <Route path="design-system" element={<DesignSystemPage />} />
            </Route>

            <Route
              path="/admin"
              element={
                <RequireAuth adminOnly>
                  <AppShell>
                    <Outlet />
                  </AppShell>
                </RequireAuth>
              }
            >
              <Route index element={<AdminPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

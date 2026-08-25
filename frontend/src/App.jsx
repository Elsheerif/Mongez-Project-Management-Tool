import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, HashRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router";
import ErrorBoundary from "./components/ErrorBoundary";
import ProtectedLayout from "./components/layout/ProtectedLayout";
import PageSkeleton from "./components/loading/PageSkeleton";
import PremiumSpinner from "./components/loading/PremiumSpinner";
import { useAuthSessionQuery } from "./hooks/useAuthQueries";
import { shouldContinueInitialOnboarding } from "./lib/onboardingStorage";
import {
  buildInvitationPath,
  getPendingInvitationToken,
} from "./lib/invitationStorage";
import { AppProvider } from "./pages/AppContext";
import Home from "./pages/home/Home";
import { useTranslation } from "react-i18next";
import AcceptInvitationPage from "./pages/AcceptInvitationPage.jsx/AcceptInvitationPage";
import { useSelector } from "react-redux";
import { applyThemeMode } from "./lib/themeMode";

const LandingPage = lazy(() => import("./pages/landing/LandingPage"));
const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));
const ResetPasswordPage = lazy(() => import("./pages/auth/ResetPasswordPage"));
const VerifyEmailPage = lazy(() => import("./pages/auth/VerifyEmailPage"));
const OnboardingPage = lazy(() => import("./pages/onboarding/OnboardingPage"));
const SpacesPage = lazy(() => import("./pages/spaces/SpacesPage"));
const WhiteBoardPage = lazy(() => import("./pages/whiteboard/WhiteBoardPage"));
const AiAssistantPage = lazy(() => import("./pages/aiChat/AiAssistantPage"));
const TaskDetailsPage = lazy(() => import("./pages/dashboard/TaskDetailsPage"));
const DashboardPage = lazy(() => import("./pages/dashboard/DashboardPage"));
const TableView = lazy(() => import("./pages/dashboard/TableView"));
const TimelineView = lazy(() => import("./pages/dashboard/TimelineView"));
const ListView = lazy(() => import("./pages/dashboard/ListView"));
const CalendarPage = lazy(() => import("./pages/calendar/CalendarPage"));
const IntegrationsPage = lazy(() => import("./pages/settings/IntegrationsPage"));
const SettingsBillingPage = lazy(() => import("./pages/settings/SettingsBillingPage"));
const SettingsMembersPage = lazy(() => import("./pages/settings/SettingsMembersPage"));
const ReportsPage = lazy(() => import("./pages/reports/ReportsPage"));
const SearchPage = lazy(() => import("./pages/search/SearchPage"));
const MyWorkPage = lazy(() => import("./pages/mywork/MyWorkPage"));
const InboxPage = lazy(() => import("./pages/Inbox/InboxPage"));
const SettingsLayout = lazy(() => import("./pages/settings/SettingsLayout"));
const SettingsPage = lazy(() => import("./pages/settings/SettingsPage"));
const NotificationsPage = lazy(() => import("./pages/notifications/NotificationsPage"));
const SecurityPage = lazy(() => import("./pages/security/SecurityPage"));
const SettingsAuditLogPage = lazy(() => import("./pages/settings/SettingsAuditLogPage"));
const SettingsTrashPage = lazy(() => import("./pages/settings/SettingsTrashPage"));
const SettingsWorkspaceDataPage = lazy(() => import("./pages/settings/SettingsWorkspaceDataPage"));
const KanbanBoard = lazy(() => import("./pages/kanbanboard/KanbanBoard"));
const ApprovalsPage = lazy(() => import("./pages/approvals/ApprovalsPage"));
const WorkflowInstancesList = lazy(() => import("./pages/workflow/WorkflowInstancesList"));
const WorkflowBuilder = lazy(() => import("./pages/workflow/WorkflowBuilder"));
const OAuthCallbackPage = lazy(() => import("./pages/auth/OAuthCallbackPage"));

function FullScreenLoader() {
  const { t } = useTranslation();

  return <PremiumSpinner label={t("authUi.loadingWorkspace")} fullScreen />;
}

function getAuthenticatedEntryPath() {
  const pendingToken = getPendingInvitationToken();
  if (pendingToken) {
    return buildInvitationPath(pendingToken);
  }

  if (shouldContinueInitialOnboarding()) {
    return "/onboarding";
  }

  return "/dashboard";
}

function PublicOnlyRoute({ isAuthenticated, authReady, children }) {
  if (!authReady) {
    return <FullScreenLoader />;
  }

  if (isAuthenticated) {
    return <Navigate to={getAuthenticatedEntryPath()} replace />;
  }

  return children;
}

function ProtectedShell({ isAuthenticated, authReady }) {
  const location = useLocation();

  if (!authReady) {
    return <FullScreenLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const pendingToken = getPendingInvitationToken();
  if (pendingToken && !location.pathname.startsWith("/invitation")) {
    return <Navigate to={buildInvitationPath(pendingToken)} replace />;
  }

  if (shouldContinueInitialOnboarding() && location.pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const [path, setPath] = useState([]);
  const { i18n } = useTranslation();
  const [language, setLanguage] = useState(() => (i18n.resolvedLanguage || i18n.language || "en").slice(0, 2));
  const authSession = useAuthSessionQuery();
  const authReady = !authSession.isLoading;
  const isAuthenticated = Boolean(authSession.data?.isAuthenticated);

  useEffect(() => {
    if (isAuthenticated) {
      const pendingToken = getPendingInvitationToken();
      if (pendingToken && !window.location.pathname.startsWith("/invitation")) {
        navigate(buildInvitationPath(pendingToken));
      }
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    const handleLanguageChange = (nextLanguage) => {
      const resolvedLanguage = String(nextLanguage || i18n.resolvedLanguage || i18n.language || "en").slice(0, 2);
      setLanguage((currentLanguage) => (currentLanguage === resolvedLanguage ? currentLanguage : resolvedLanguage));
    };

    i18n.on?.("languageChanged", handleLanguageChange);
    return () => {
      i18n.off?.("languageChanged", handleLanguageChange);
    };
  }, [i18n]);

  useEffect(() => {
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = language;
    window.localStorage.setItem("mongez.language", language);
  }, [language]);

  return (
    <Suspense fallback={<PageSkeleton />}>
      <ErrorBoundary>
        <div className="route-transition-shell">
        <Routes location={location}>
        <Route
          path="/"
          element={
            !authReady ? (
              <FullScreenLoader />
            ) : isAuthenticated ? (
              <Navigate to={getAuthenticatedEntryPath()} replace />
            ) : (
              <LandingPage />
            )
          }
        />
        <Route
          path="/login"
          element={
            <PublicOnlyRoute authReady={authReady} isAuthenticated={isAuthenticated}>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/invitation"
          element={
            <AcceptInvitationPage />
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute authReady={authReady} isAuthenticated={isAuthenticated}>
              <RegisterPage />
            </PublicOnlyRoute>
          }
        />
        <Route path="/forgot-password" element={<ResetPasswordPage />} />
        <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        <Route element={<ProtectedShell authReady={authReady} isAuthenticated={isAuthenticated} />}>
          <Route path="/onboarding" element={<OnboardingPage />} />

          <Route
            element={
              <AppProvider>
                <ProtectedLayout setLanguage={setLanguage} language={language} />
              </AppProvider>
            }
          >
            <Route element={<Home path={path} setPath={setPath} />}>
              <Route path="spaces" element={<SpacesPage setPath={setPath} />} />
              <Route path="board/:boardId/kanban" element={<KanbanBoard setPath={setPath} />} />
              <Route path="board/:boardId/list" element={<ListView />} />
              <Route path="whiteboard" element={<WhiteBoardPage />} />
              <Route path="ai-assistant" element={<AiAssistantPage />} />
              <Route path="tasks/:taskId" element={<TaskDetailsPage />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="board/:boardId/table" element={<TableView />} />
              <Route path="board/:boardId/timeline" element={<TimelineView />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="approvals" element={<ApprovalsPage />} />
              <Route path="workflows" element={<WorkflowInstancesList />} />
              <Route path="workflows/builder" element={<WorkflowBuilder />} />
              <Route path="reports" element={<ReportsPage setPath={setPath} />} />
              <Route path="my-work" element={<MyWorkPage setPath={setPath} />} />
              <Route path="search" element={<SearchPage />} />
              <Route path="inbox" element={<InboxPage setPath={setPath} />} />
              <Route path="settings" element={<SettingsLayout />}>
                <Route index element={<SettingsPage setPath={setPath} />} />
                <Route path="notifications" element={<NotificationsPage setPath={setPath} />} />
                <Route path="security" element={<SecurityPage setPath={setPath} />} />
                <Route path="audit-log" element={<SettingsAuditLogPage setPath={setPath} />} />
                <Route path="members" element={<SettingsMembersPage setPath={setPath} />} />
                <Route path="trash" element={<SettingsTrashPage setPath={setPath} />} />
                <Route path="workspace-data" element={<SettingsWorkspaceDataPage setPath={setPath} />} />
                <Route path="billing" element={<SettingsBillingPage setPath={setPath} />} />
                <Route path="integrations" element={<IntegrationsPage setPath={setPath} />} />
              </Route>
            </Route>
          </Route>
        </Route>

        <Route
          path="*"
          element={
            <Navigate
              to={isAuthenticated ? getAuthenticatedEntryPath() : "/"}
              replace
            />
          }
        />
        </Routes>
      </div>
      </ErrorBoundary>
    </Suspense>
  );
}

function App() {
  const { t } = useTranslation();

  const mode = useSelector(
    state => state.theme.mode
);

useEffect(() => {
    applyThemeMode(mode);
}, [mode]);

  const Router = import.meta.env.BASE_URL === "/" ? BrowserRouter : HashRouter;

  return (
    <ErrorBoundary fallbackMessage={t("authUi.shellFailed")}>
      <Router>
        <AppContent />
      </Router>
    </ErrorBoundary>
  );
}

export default App;

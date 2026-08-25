import { Outlet, useLocation } from "react-router";
import SettingsSidebar from "./sections/SettingsSidebar";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import { Suspense } from "react";
import ErrorBoundary from "../../components/ErrorBoundary";

export default function SettingsLayout() {
  const location = useLocation();
  const { dir } = useLocaleDirection();

  const getActiveId = () => {
    const path = location.pathname;
    if (path.endsWith("/notifications")) return "notifications";
    if (path.endsWith("/security")) return "security";
    if (path.endsWith("/audit-log")) return "audit";
    if (path.endsWith("/members")) return "members";
    if (path.endsWith("/billing")) return "billing";
    if (path.endsWith("/integrations")) return "integrations";
    return "profile";
  };

  const activeId = getActiveId();

  return (
    <div className="settings-layout flex flex-1 flex-col overflow-hidden md:flex-row" dir={dir}>
      <SettingsSidebar activeId={activeId} />
      <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-900 animate-fadeIn">
        <Suspense fallback={
          <div className="mx-auto max-w-6xl px-6 py-6 space-y-6 animate-pulse">
            <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded-xl w-1/4"></div>
            <div className="h-32 bg-slate-200 dark:bg-slate-700 rounded-2xl w-full"></div>
            <div className="h-32 bg-slate-200 dark:bg-slate-700 rounded-2xl w-full"></div>
          </div>
        }>
          <ErrorBoundary key={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </Suspense>
      </div>
    </div>
  );
}

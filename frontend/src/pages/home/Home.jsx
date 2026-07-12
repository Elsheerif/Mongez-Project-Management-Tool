import { useCallback, useState } from "react";
import Navbar from "../../components/layout/Navbar";
import AISidebar from "../../components/ai/AISidebar";
import NotificationNudge from "../../components/notifications/NotificationNudge";
import DepartmentScopeBanner from "../../components/workspace/DepartmentScopeBanner";
import FAB from "../../components/ui/FAB";
import PostOnboardingWalkthrough from "../../components/onboarding/PostOnboardingWalkthrough";
import { Outlet, useOutletContext, useLocation } from "react-router";
import { useAppContext } from "../AppContext";
import { completePostOnboardingWalkthrough, shouldShowPostOnboardingWalkthrough } from "../../lib/onboardingStorage";
import { useEffect } from "react";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import ErrorBoundary from "../../components/ErrorBoundary";

const Home = ({ path, setPath }) => {
  const { dir } = useLocaleDirection();
  const location = useLocation();
  const [aiOpen, setAiOpen] = useState(false);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const { activeBoard } = useAppContext();
  const layoutContext = useOutletContext() || {};
  const { onToggleSidebar, isSidebarOpen = true } = layoutContext;

  const toggleAI = useCallback(() => setAiOpen((v) => !v), []);
  const closeWalkthrough = useCallback(() => {
    completePostOnboardingWalkthrough();
    setWalkthroughOpen(false);
  }, []);

  useEffect(() => {
    if (shouldShowPostOnboardingWalkthrough()) {
      setWalkthroughOpen(true);
    }
  }, []);

  return (
    <>
        {/* Main */}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden" dir={dir}>
          <Navbar
            onToggleAI={toggleAI}
            onToggleSidebar={onToggleSidebar}
            isSidebarOpen={isSidebarOpen}
            path={path}
          />
          <DepartmentScopeBanner className="mx-3 mt-3 shrink-0 sm:mx-5" />
          <ErrorBoundary key={location.pathname.split("/")[1] || "root"}>
            <Outlet context={{ setPath, activeBoard }} />
          </ErrorBoundary>
        </main>

      {/* Portals / overlays */}
      <FAB />
      <NotificationNudge />
      <AISidebar open={aiOpen} onClose={() => setAiOpen(false)} />
      <PostOnboardingWalkthrough open={walkthroughOpen} onClose={closeWalkthrough} />
    </>
  );
}

export default Home;

import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink } from "react-router";
import { useTranslation } from "react-i18next";
import NavBreadcrumb from "./NavBreadcrumb";
import { logout } from "../../services/api/authService";
import { useAppContext } from "../../pages/AppContext";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import { resolveAvatarUrl } from "../../utils/avatarUrl";
import NotificationBellButton from "./NotificationBellButton";
import GlobalSearchPopover from "./GlobalSearchPopover";
import mongezAIMark from "../../assets/MongezAILogo.svg";

const Navbar = ({ onToggleAI, onToggleSidebar, isSidebarOpen = true, path }) => {
  const { t } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef(null);
  const { user } = useAppContext();
  const userAvatarUrl = resolveAvatarUrl(user?.avatarUrl);

  const userInitials = useMemo(() => {
    const source = user?.name || user?.email || "User";
    return source
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }, [user?.email, user?.name]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    };
    if (showUserMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showUserMenu]);

  const handleLogout = async () => {
    await logout();
    window.location.href = "/login";
  };

  return (
    <header className="sticky top-0 z-20 flex min-h-16 w-full flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 text-slate-950 shadow-sm transition-colors duration-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:flex-nowrap sm:gap-3 sm:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        {onToggleSidebar ? (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200"
            aria-label={t(isSidebarOpen ? "layout.closeSidebar" : "layout.openSidebar")}
          >
            <i className={`fa-solid ${isSidebarOpen ? "fa-xmark" : "fa-bars"}`} />
          </button>
        ) : null}
        <NavBreadcrumb path={path} />
      </div>

      <GlobalSearchPopover />

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <div className="header-actions">
          <button
            type="button"
            className="flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            data-tour="ai-agents"
            onClick={onToggleAI}
            aria-label={t("layout.aiAgents")}
          >
            <img src={mongezAIMark} alt="" className="h-5 w-5 shrink-0 gap-0" />
            <span className="hidden sm:inline">{t("layout.aiAgents")}</span>
            <span className="hidden rounded bg-blue-100 px-1 py-0.5 text-[10px] font-bold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 md:inline">
              {t("New")}
            </span>
          </button>
        </div>

        <NotificationBellButton />

        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setShowUserMenu((current) => !current)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700 hover:ring-2 hover:ring-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:ring-slate-600"
            aria-label={t("layout.userMenu")}
          >
            {userAvatarUrl ? (
              <img src={userAvatarUrl} alt={t("settingsProfilePage.profileAvatar")} className="h-full w-full rounded-full object-cover" />
            ) : (
              userInitials
            )}
          </button>

          {showUserMenu ? (
            <div className={`absolute ${isRTL ? "left-0" : "right-0"} z-30 mt-2 w-48 rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800`}>
              <NavLink
                to="/spaces"
                className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700"
                onClick={() => setShowUserMenu(false)}
              >
                {t("layout.workspaceMenu")}
              </NavLink>
              <NavLink
                to="/settings/billing"
                className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700"
                onClick={() => setShowUserMenu(false)}
              >
                {t("Billing")}
              </NavLink>
              <hr className="my-1 border-slate-200 dark:border-slate-700" />
              <button
                type="button"
                onClick={handleLogout}
                className={`w-full px-4 py-2 text-sm text-red-400 hover:text-red-500 dark:hover:bg-red-900/20 ${isRTL ? "text-right" : "text-left"}`}
              >
                {t("logout")}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
};

export default Navbar;

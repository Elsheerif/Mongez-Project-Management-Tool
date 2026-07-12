import { useCallback, useMemo, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { useAppContext } from "../../pages/AppContext";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import {
  useNotifications,
  useUnreadNotificationCount,
  useMarkNotificationAsRead,
} from "../../hooks/api/notifications/useNotifications";
import { mapBackendNotification, resolveNotificationUrl } from "../../utils/notificationUtils";
import MongezAIIcon from "../ui/MongezAIIcon";

const HOVER_CLOSE_DELAY_MS = 180;

const NotificationBellButton = () => {
  const { t } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const navigate = useNavigate();
  const { activeSpace } = useAppContext();
  const spaceId = activeSpace?.id || "";
  const containerRef = useRef(null);
  const closeTimerRef = useRef(null);
  const [open, setOpen] = useState(false);

  const { data: notificationsData, isLoading } = useNotifications({ limit: 1, spaceId });
  const { data: countData } = useUnreadNotificationCount(spaceId);
  const markReadMutation = useMarkNotificationAsRead();
  const unreadCount = countData?.unread ?? 0;

  const latestNotification = useMemo(() => {
    const items = notificationsData?.items || notificationsData?.data || [];
    if (!items.length) {
      return null;
    }
    return mapBackendNotification(items[0], t);
  }, [notificationsData, t]);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => setOpen(false), HOVER_CLOSE_DELAY_MS);
  }, [clearCloseTimer]);

  const handleOpen = useCallback(() => {
    clearCloseTimer();
    setOpen(true);
  }, [clearCloseTimer]);

  const handleNotificationClick = useCallback(async () => {
    if (!latestNotification) {
      navigate("/inbox");
      setOpen(false);
      return;
    }

    if (latestNotification.unread) {
      markReadMutation.mutate({ id: latestNotification.id, spaceId });
    }

    const url = resolveNotificationUrl(latestNotification);
    navigate(url || "/inbox");
    setOpen(false);
  }, [latestNotification, markReadMutation, navigate, spaceId]);

  return (
    <div
      ref={containerRef}
      className="notification-bell-wrap relative"
      onMouseEnter={handleOpen}
      onMouseLeave={scheduleClose}
      onFocus={handleOpen}
      onBlur={(event) => {
        if (!containerRef.current?.contains(event.relatedTarget)) {
          scheduleClose();
        }
      }}
    >
      <button
        type="button"
        className="notification-bell-btn relative rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-300"
        aria-label={t("layout.notifications")}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => navigate("/inbox")}
      >
        <i className="fa-regular fa-bell text-[17px]" />
        {unreadCount > 0 ? (
          <span className="absolute top-2 right-2 flex h-2 w-2 items-center justify-center">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-40" />
            <span className="relative h-2 w-2 rounded-full bg-red-500" />
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          className={`notification-bell-popover fixed inset-x-3 top-16 z-40 mt-2 max-h-[calc(100dvh-5rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800 sm:absolute sm:inset-x-auto sm:top-auto sm:w-80 ${isRTL ? "sm:left-0" : "sm:right-0"}`}
          role="tooltip"
        >
          <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-700">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t("layout.latestNotification")}
            </p>
          </div>

          {isLoading ? (
            <div className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              {t("layout.notificationsLoading")}
            </div>
          ) : latestNotification ? (
            <button
              type="button"
              onClick={handleNotificationClick}
              className={`notification-bell-preview w-full px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-700/60 ${isRTL ? "text-right" : "text-left"}`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${latestNotification.iconBg}`}
                >
                  {latestNotification.icon === "mongez-ai" ? (
                    <MongezAIIcon className="text-sm" aria-hidden="true" />
                  ) : (
                    <i className={`fa-solid ${latestNotification.icon} ${latestNotification.iconColor} text-sm`} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {latestNotification.title}
                  </p>
                  {latestNotification.description ? (
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {latestNotification.description}
                    </p>
                  ) : null}
                  <p className="mt-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    {latestNotification.time}
                  </p>
                </div>
                {latestNotification.unread ? (
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-sky-500" aria-hidden="true" />
                ) : null}
              </div>
            </button>
          ) : (
            <div className="px-4 py-6 text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-700">
                <i className="fa-regular fa-bell text-slate-400" />
              </div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{t("layout.notificationsEmpty")}</p>
            </div>
          )}

          <div className="border-t border-slate-100 px-3 py-2 dark:border-slate-700">
            <NavLink
              to="/inbox"
              className="notification-bell-inbox-link flex min-h-10 items-center justify-center rounded-lg px-3 py-2 text-xs font-semibold text-sky-600 transition hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/30"
              onClick={() => setOpen(false)}
            >
              {t("layout.viewAllNotifications")}
              {unreadCount > 0 ? (
                <span className={`rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-600 dark:bg-red-900/40 dark:text-red-300 ${isRTL ? "mr-2" : "ml-2"}`}>
                  {unreadCount}
                </span>
              ) : null}
            </NavLink>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default NotificationBellButton;

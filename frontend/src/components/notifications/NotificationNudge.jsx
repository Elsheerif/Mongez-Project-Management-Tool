import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { useAppContext } from "../../pages/AppContext";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import {
  useNotifications,
  useMarkNotificationAsRead,
} from "../../hooks/api/notifications/useNotifications";
import { mapBackendNotification, resolveNotificationUrl } from "../../utils/notificationUtils";
import { dismissNotificationNudge, shouldShowNotificationNudge } from "../../lib/notificationNudgeStorage";
import { subscribeNotificationToast } from "../../lib/notificationToastBridge";
import MongezAIIcon from "../ui/MongezAIIcon";

const SHOW_DELAY_MS = 800;

const NotificationNudge = () => {
  const [visible, setVisible] = useState(false);
  const [activeNotification, setActiveNotification] = useState(null);
  const { t } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const navigate = useNavigate();
  const { activeSpace } = useAppContext();
  const spaceId = activeSpace?.id || "";
  const markReadMutation = useMarkNotificationAsRead();

  const { data: notificationsData, isLoading } = useNotifications({ limit: 5, spaceId });

  const latestUnread = (() => {
    const items = notificationsData?.items || notificationsData?.data || [];
    const unreadItems = items.filter((item) => item.status !== "READ");
    if (!unreadItems.length) {
      return null;
    }
    return mapBackendNotification(unreadItems[0], t);
  })();

  const showNotification = (notification) => {
    if (!notification?.id || !shouldShowNotificationNudge(notification.id)) {
      return;
    }

    setActiveNotification(notification);
    setVisible(true);
  };

  useEffect(() => {
    return subscribeNotificationToast((notification) => {
      showNotification(mapBackendNotification(notification, t));
    });
  }, [t]);

  useEffect(() => {
    if (visible || activeNotification || isLoading || !latestUnread) {
      return undefined;
    }

    if (!shouldShowNotificationNudge(latestUnread.id)) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      showNotification(latestUnread);
    }, SHOW_DELAY_MS);

    return () => window.clearTimeout(timeoutId);
  }, [activeNotification, isLoading, latestUnread, visible]);

  const closeNudge = () => {
    if (activeNotification?.id) {
      dismissNotificationNudge(activeNotification.id);
    }
    setVisible(false);
    setActiveNotification(null);
  };

  const openNotification = () => {
    if (!activeNotification) {
      navigate("/inbox");
      closeNudge();
      return;
    }

    if (activeNotification.unread) {
      markReadMutation.mutate({ id: activeNotification.id, spaceId: activeNotification.spaceId || spaceId });
    }

    const targetUrl = resolveNotificationUrl(activeNotification) || "/inbox";
    dismissNotificationNudge(activeNotification.id);
    setVisible(false);
    setActiveNotification(null);
    navigate(targetUrl);
  };

  if (!visible || !activeNotification) {
    return null;
  }

  return (
    <div
      className={`fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] z-[250] w-[calc(100vw-1.5rem)] max-w-[340px] rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xl transition-all duration-300 dark:border-slate-700 dark:bg-slate-800 ${isRTL ? "left-3 sm:left-6" : "right-3 sm:right-6"}`}
      role="status"
      aria-live="polite"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <div className={`mb-3 flex items-start gap-2.5 ${isRTL ? "flex-row-reverse text-right" : ""}`}>
        <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${activeNotification.iconBg}`}>
          {activeNotification.icon === "mongez-ai" ? (
            <MongezAIIcon className="text-[16px]" aria-hidden="true" />
          ) : (
            <i className={`fa-solid ${activeNotification.icon} ${activeNotification.iconColor} text-[14px]`} aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold leading-snug text-slate-800 dark:text-slate-100">
            {activeNotification.title}
          </p>
          {activeNotification.description ? (
            <p className="mt-1 text-[12px] leading-relaxed text-slate-600 dark:text-slate-300">
              {activeNotification.description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={closeNudge}
          className="text-slate-400 transition-colors hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
          aria-label={t("notificationNudge.dismiss")}
        >
          <i className="fa-solid fa-xmark" />
        </button>
      </div>

      <button
        type="button"
        onClick={openNotification}
        className="w-full rounded-lg bg-sky-500 px-3 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-sky-600"
      >
        {t("notificationNudge.view")}
      </button>
    </div>
  );
};

export default NotificationNudge;

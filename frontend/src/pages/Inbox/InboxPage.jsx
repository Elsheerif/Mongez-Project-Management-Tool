import { useState, useCallback, useMemo, useEffect } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import Button from "../../components/ui/Button";
import NotificationItem from "../../components/Inbox/NotificationItem";
import BulkActionBar from "./sections/BulkActionBar";
import EmptyInbox from "./EmptyInbox";
import InboxFilterTabs from "./sections/InboxFilterTabs";
import { useAppContext } from "../../pages/AppContext";
import useLocaleDirection from "../../hooks/useLocaleDirection";
import { useVirtualList } from "../../hooks/useVirtualList";
import {
  useNotifications,
  useMarkNotificationAsRead,
  useMarkAllNotificationsAsRead,
  useDeleteNotification,
} from "../../hooks/api/notifications/useNotifications";
import { mapBackendNotification, resolveNotificationUrl } from "../../utils/notificationUtils";

export default function InboxPage({ setPath }) {
  const { t } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const { activeSpace } = useAppContext();
  const spaceId = activeSpace?.id || "";
  const navigate = useNavigate();

  const { data: notificationsData, isLoading, isError, error } = useNotifications({ limit: 100, spaceId });
  const markReadMutation = useMarkNotificationAsRead();
  const deleteNotificationMutation = useDeleteNotification();
  const markAllReadMutation = useMarkAllNotificationsAsRead();

  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState(new Set());

  useEffect(() => {
    setPath?.([
      {
        name: activeSpace?.name || t("common.workspace"),
        color: "text-slate-400",
        ref: "",
      },
      {
        name: t("inboxPage.breadcrumb"),
        color: "text-slate-800",
        ref: "",
      },
    ]);
  }, [activeSpace?.name, setPath, t]);

  const mappedNotifications = useMemo(() => {
    return (notificationsData?.items || notificationsData?.data || []).map((notification) =>
      mapBackendNotification(notification, t),
    );
  }, [notificationsData, t]);

  const filteredNotifications = useMemo(() => {
    if (activeFilter === "all") return mappedNotifications;
    if (activeFilter === "mentions") return mappedNotifications.filter(n => n.type === "COMMENT_MENTION");
    if (activeFilter === "assigned") return mappedNotifications.filter(n => n.type === "TASK_ASSIGNED");
    if (activeFilter === "comments") return mappedNotifications.filter(n => n.type === "COMMENT_MENTION");
    if (activeFilter === "updates") return mappedNotifications.filter(n => n.type === "TASK_UPDATED" || n.type === "APPROVAL_RESOLVED");
    return mappedNotifications;
  }, [mappedNotifications, activeFilter]);

  const filterTabs = useMemo(() => {
    return [
      { id: "all", label: "All", count: mappedNotifications.length },
      { id: "mentions", label: "Mentions", count: mappedNotifications.filter(n => n.type === "COMMENT_MENTION").length },
      { id: "assigned", label: "Assigned", count: mappedNotifications.filter(n => n.type === "TASK_ASSIGNED").length },
      { id: "comments", label: "Comments", count: mappedNotifications.filter(n => n.type === "COMMENT_MENTION").length },
      { id: "updates", label: "Updates", count: mappedNotifications.filter(n => n.type === "TASK_UPDATED" || n.type === "APPROVAL_RESOLVED").length },
    ];
  }, [mappedNotifications]);

  const allSelected = useMemo(
    () => selectedIds.size === filteredNotifications.length && filteredNotifications.length > 0,
    [selectedIds, filteredNotifications]
  );
  const shouldVirtualizeNotifications = filteredNotifications.length > 40;
  const {
    handleScroll: handleNotificationVirtualScroll,
    measureViewport: measureNotificationViewport,
    totalHeight: notificationVirtualHeight,
    virtualItems: virtualNotifications,
  } = useVirtualList(filteredNotifications, { itemHeight: 108, overscan: 8 });

  const handleSelect = useCallback((id, checked) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      checked ? next.add(id) : next.delete(id);
      return next;
    });
  }, []);

  const handleSelectAll = useCallback((checked) => {
    setSelectedIds(checked ? new Set(filteredNotifications.map((n) => n.id)) : new Set());
  }, [filteredNotifications]);

  const handleBulkMarkRead = useCallback(async () => {
    try {
      await Promise.all(
        Array.from(selectedIds).map(id => markReadMutation.mutateAsync({ id, spaceId }))
      );
      setSelectedIds(new Set());
    } catch (err) {
      console.error("Failed to mark notifications read in bulk:", err);
    }
  }, [selectedIds, markReadMutation, spaceId]);

  const handleBulkArchive = useCallback(async () => {
    try {
      await Promise.all(
        Array.from(selectedIds).map(id => deleteNotificationMutation.mutateAsync({ id, spaceId }))
      );
      setSelectedIds(new Set());
    } catch (err) {
      console.error("Failed to archive notifications in bulk:", err);
    }
  }, [selectedIds, deleteNotificationMutation, spaceId]);

  const handleMarkAllRead = useCallback(async () => {
    try {
      await markAllReadMutation.mutateAsync({ spaceId });
    } catch (err) {
      console.error("Failed to mark all notifications read:", err);
    }
  }, [spaceId, markAllReadMutation]);

  const handleAction = useCallback(async (notifId, actionId) => {
    if (actionId === "archive" || actionId === "dismiss") {
      try {
        await deleteNotificationMutation.mutateAsync({ id: notifId, spaceId });
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(notifId);
          return next;
        });
      } catch (err) {
        console.error("Failed to delete notification:", err);
      }
    } else if (actionId === "read") {
      try {
        await markReadMutation.mutateAsync({ id: notifId, spaceId });
      } catch (err) {
        console.error("Failed to mark notification as read:", err);
      }
    } else {
      console.info(`Action "${actionId}" on notification "${notifId}"`);
    }
  }, [markReadMutation, deleteNotificationMutation, spaceId]);

  const handleItemClick = useCallback(async (notifId) => {
    const notif = mappedNotifications.find(n => n.id === notifId);
    if (!notif) return;

    // Mark as read (fire-and-forget — don't block navigation)
    if (notif.unread) {
      markReadMutation.mutate({ id: notifId, spaceId });
    }

    // Navigate to the relevant entity
    const url = resolveNotificationUrl(notif);
    if (url) {
      navigate(url);
    }
  }, [mappedNotifications, markReadMutation, spaceId, navigate]);

  const renderSkeletons = () => (
    <div className="flex flex-col gap-2" role="status" aria-label="Loading notifications">
      {[1, 2, 3, 4, 5].map((n) => (
        <div key={n} className="flex items-center gap-3 px-4 py-3.5 rounded-xl border border-slate-100 bg-white animate-pulse">
          <div className="w-4 h-4 rounded bg-slate-200" />
          <div className="w-10 h-10 rounded-full bg-slate-200 shrink-0" />
          <div className="flex-1 space-y-2 min-w-0">
            <div className="h-3 w-1/3 rounded bg-slate-200" />
            <div className="h-3.5 w-3/4 rounded bg-slate-200" />
            <div className="h-2 w-1/5 rounded bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );

  if (isError) {
    return (
      <div className="flex min-h-full flex-1 items-center justify-center bg-slate-50 px-4 py-8 dark:bg-slate-900">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-red-50 p-5 text-center text-red-700 sm:p-6">
          <h3 className="font-bold text-lg mb-2">{t("inboxPage.failedTitle")}</h3>
          <p className="text-sm">{error?.message || t("inboxPage.unavailable")}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <main className={`flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6 ${isRTL ? "text-right" : "text-left"}`} aria-label={t("inboxPage.aria")} dir={isRTL ? "rtl" : "ltr"}>
        <div className="max-w-[760px] mx-auto">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="flex items-center gap-2.5 text-[20px] font-bold text-slate-800 dark:text-slate-100">
              <i className="fa-solid fa-inbox text-sky-500" aria-hidden="true" />
              Inbox
            </h1>
            {mappedNotifications.some(n => n.unread) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMarkAllRead}
                className="flex min-h-9 w-full items-center justify-center gap-1.5 text-xs font-medium text-sky-500 hover:text-sky-600 sm:w-auto"
              >
                <i className="fa-solid fa-check-double" />
                Mark all as read
              </Button>
            )}
          </div>

          <InboxFilterTabs
            tabs={filterTabs}
            activeId={activeFilter}
            onChange={setActiveFilter}
          />

          <BulkActionBar
            total={filteredNotifications.length}
            selectedCount={selectedIds.size}
            allSelected={allSelected}
            onSelectAll={handleSelectAll}
            onMarkRead={handleBulkMarkRead}
            onArchive={handleBulkArchive}
          />

          {isLoading ? (
            renderSkeletons()
          ) : filteredNotifications.length === 0 ? (
            <EmptyInbox />
          ) : shouldVirtualizeNotifications ? (
            <div
              ref={measureNotificationViewport}
              onScroll={handleNotificationVirtualScroll}
              className="inbox-virtual-list relative max-h-[calc(100dvh-245px)] overflow-y-auto pr-1"
              role="list"
              aria-label={t("inboxPage.notificationsAria")}
            >
              <div className="relative" style={{ height: notificationVirtualHeight }}>
                {virtualNotifications.map(({ item: notif, offsetTop }) => (
                  <div
                    key={notif.id}
                    className="absolute left-0 right-0 py-1"
                    style={{ transform: `translateY(${offsetTop}px)`, minHeight: 108 }}
                  >
                    <NotificationItem
                      notif={notif}
                      selected={selectedIds.has(notif.id)}
                      onSelect={(checked) => handleSelect(notif.id, checked)}
                      onAction={handleAction}
                      onClick={() => handleItemClick(notif.id)}
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2" role="list" aria-label={t("inboxPage.notificationsAria")}>
              {filteredNotifications.map((notif) => (
                <NotificationItem
                  key={notif.id}
                  notif={notif}
                  selected={selectedIds.has(notif.id)}
                  onSelect={(checked) => handleSelect(notif.id, checked)}
                  onAction={handleAction}
                  onClick={() => handleItemClick(notif.id)}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}

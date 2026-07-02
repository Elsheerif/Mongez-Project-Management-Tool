export const NOTIFICATION_TYPE_CONFIG = {
  TASK_ASSIGNED: { icon: "fa-user-plus", color: "text-sky-500", bg: "bg-sky-100 dark:bg-sky-900/30" },
  TASK_DUE: { icon: "fa-clock", color: "text-red-500", bg: "bg-red-100 dark:bg-red-900/30" },
  TASK_UPDATED: { icon: "fa-clock", color: "text-amber-500", bg: "bg-amber-100 dark:bg-amber-900/30" },
  COMMENT_MENTION: { icon: "fa-at", color: "text-sky-500", bg: "bg-sky-100 dark:bg-sky-900/30" },
  APPROVAL_REQUESTED: { icon: "fa-triangle-exclamation", color: "text-red-500", bg: "bg-red-100 dark:bg-red-900/30" },
  APPROVAL_RESOLVED: { icon: "fa-check-circle", color: "text-emerald-500", bg: "bg-emerald-100 dark:bg-emerald-900/30" },
  FILE_UPLOADED: { icon: "fa-arrow-up-from-bracket", color: "text-indigo-500", bg: "bg-indigo-100 dark:bg-indigo-900/30" },
  AI_INSIGHT: { icon: "mongez-ai", color: "text-purple-500", bg: "bg-purple-100 dark:bg-purple-900/30" },
  SYSTEM: { icon: "fa-triangle-exclamation", color: "text-amber-600", bg: "bg-amber-100 dark:bg-amber-900/30" },
  WORKFLOW_APPROVAL_REQUEST: { icon: "fa-stamp", color: "text-rose-500", bg: "bg-rose-100 dark:bg-rose-900/30" },
  DIGEST: { icon: "fa-envelope-open-text", color: "text-indigo-500", bg: "bg-indigo-100 dark:bg-indigo-900/30" },
};

export function formatNotificationTime(createdAt, t) {
  if (!createdAt) {
    return t("inboxPage.justNow");
  }

  const diff = Date.now() - new Date(createdAt).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) {
    return days === 1 ? t("inboxPage.yesterday") : t("inboxPage.daysAgo", { count: days });
  }
  if (hours > 0) {
    return hours === 1 ? t("inboxPage.hourAgo") : t("inboxPage.hoursAgo", { count: hours });
  }
  if (minutes > 0) {
    return minutes === 1 ? t("inboxPage.minuteAgo") : t("inboxPage.minutesAgo", { count: minutes });
  }
  return t("inboxPage.justNow");
}

export function mapBackendNotification(n, t) {
  const cfg = NOTIFICATION_TYPE_CONFIG[n.type] || {
    icon: "fa-bell",
    color: "text-slate-500",
    bg: "bg-slate-100 dark:bg-slate-700",
  };

  const actions = [];
  if (n.status !== "READ") {
    actions.push({ id: "read", icon: "fa-check", title: t("inboxPage.markRead") });
  }
  actions.push({ id: "archive", icon: "fa-box-archive", title: t("inboxPage.archive") });

  return {
    id: n.id,
    type: n.type,
    unread: n.status !== "READ",
    iconBg: cfg.bg,
    iconColor: cfg.color,
    icon: cfg.icon,
    title: n.title,
    description: n.body,
    time: formatNotificationTime(n.createdAt, t),
    createdAt: n.createdAt,
    project: n.spaceId ? "Workspace Notification" : "System Notification",
    actions,
    entityType: n.entityType || null,
    entityId: n.entityId || null,
    spaceId: n.spaceId || null,
  };
}

export function resolveNotificationUrl(notif) {
  const { type, entityType, entityId } = notif;
  const et = (entityType || "").toLowerCase();

  if (
    et === "task" ||
    type === "TASK_ASSIGNED" ||
    type === "TASK_DUE" ||
    type === "TASK_UPDATED" ||
    type === "COMMENT_MENTION" ||
    type === "FILE_UPLOADED"
  ) {
    if (entityId) return `/tasks/${entityId}`;
  }

  if (
    et === "workflow" ||
    type === "APPROVAL_REQUESTED" ||
    type === "APPROVAL_RESOLVED" ||
    type === "WORKFLOW_APPROVAL_REQUEST" ||
    type === "WORKFLOW_APPROVED" ||
    type === "WORKFLOW_REJECTED" ||
    type === "WORKFLOW_TIMED_OUT"
  ) {
    return `/approvals`;
  }

  if (et === "space") {
    return `/spaces`;
  }

  if (type === "AI_INSIGHT") {
    return `/ai-assistant`;
  }

  return null;
}

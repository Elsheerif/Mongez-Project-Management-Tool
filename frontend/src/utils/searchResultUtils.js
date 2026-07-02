export function mapSearchResults({ rawSearchResults, spaceMembers, query, locale, t }) {
  if (!query?.trim()) {
    return [];
  }

  const list = [];
  const term = query.toLowerCase().trim();

  if (rawSearchResults && Array.isArray(rawSearchResults.tasks)) {
    rawSearchResults.tasks.forEach((task) => {
      let iconBg = "bg-sky-100 dark:bg-sky-900/30";
      let iconColor = "text-sky-500";
      let icon = "fa-clipboard-list";

      const status = (task.status || "").toUpperCase();
      if (status.includes("DONE")) {
        iconBg = "bg-emerald-100 dark:bg-emerald-900/30";
        iconColor = "text-emerald-500";
        icon = "fa-circle-check";
      } else if (status.includes("PROGRESS")) {
        icon = "fa-spinner fa-spin";
      } else if (status.includes("WAIT")) {
        iconBg = "bg-amber-100 dark:bg-amber-900/30";
        iconColor = "text-amber-500";
        icon = "fa-pause";
      }

      list.push({
        id: task.id,
        type: "tasks",
        iconBg,
        iconColor,
        icon,
        title: task.title,
        description: task.description || t("searchPage.labels.taskId", { value: task.identifier }),
        tags: [task.status, task.priority, ...(task.tags || [])].filter(Boolean),
        targetUrl: `/tasks/${task.id}`,
      });
    });
  }

  if (rawSearchResults && Array.isArray(rawSearchResults.approvals)) {
    rawSearchResults.approvals.forEach((approval) => {
      list.push({
        id: approval.id,
        type: "tasks",
        iconBg: "bg-indigo-100 dark:bg-indigo-900/30",
        iconColor: "text-indigo-500",
        icon: "fa-file-signature",
        title: approval.definition?.name || t("searchPage.labels.approvalRequest"),
        description: `${t("searchPage.labels.requestedBy", {
          name: approval.requester?.name || t("common.unknown"),
        })} · ${t("searchPage.labels.status", { value: approval.status })}`,
        tags: [t("searchPage.labels.approval"), approval.status, approval.entityType].filter(Boolean),
        targetUrl: approval.entityType === "task" && approval.entityId ? `/tasks/${approval.entityId}` : null,
      });
    });
  }

  if (rawSearchResults && Array.isArray(rawSearchResults.files)) {
    rawSearchResults.files.forEach((file) => {
      let icon = "fa-file-lines";
      const mime = (file.mimeType || "").toLowerCase();
      if (mime.includes("pdf")) icon = "fa-file-pdf";
      else if (mime.includes("excel") || mime.includes("spreadsheet") || mime.includes("xls")) icon = "fa-file-excel";
      else if (mime.includes("image")) icon = "fa-file-image";
      else if (mime.includes("word") || mime.includes("doc")) icon = "fa-file-word";

      list.push({
        id: file.id,
        type: "files",
        iconBg: "bg-sky-100 dark:bg-sky-900/30",
        iconColor: "text-sky-700",
        icon,
        title: file.fileName,
        description: file.task?.title
          ? t("searchPage.labels.uploadedIn", { title: file.task.title })
          : t("searchPage.labels.workspaceAttachment"),
        tags: [file.mimeType, file.createdAt ? new Date(file.createdAt).toLocaleDateString(locale) : null].filter(Boolean),
        targetUrl: file.task?.id ? `/tasks/${file.task.id}` : null,
      });
    });
  }

  if (rawSearchResults && Array.isArray(rawSearchResults.comments)) {
    rawSearchResults.comments.forEach((comment) => {
      list.push({
        id: comment.id,
        type: "comments",
        iconBg: "bg-yellow-100 dark:bg-yellow-900/30",
        iconColor: "text-yellow-700",
        icon: "fa-regular fa-comment",
        title: t("searchPage.labels.commentBy", { name: comment.author?.name || t("common.unknown") }),
        description: comment.content,
        tags: [t("searchPage.labels.comment"), comment.createdAt ? new Date(comment.createdAt).toLocaleDateString(locale) : null].filter(Boolean),
        targetUrl: comment.task?.id ? `/tasks/${comment.task.id}` : null,
      });
    });
  }

  if (Array.isArray(spaceMembers)) {
    spaceMembers.forEach((member) => {
      const user = member.user || {};
      const userName = user.name || "";
      const userEmail = user.email || "";

      if (userName.toLowerCase().includes(term) || userEmail.toLowerCase().includes(term)) {
        list.push({
          id: member.id || user.id,
          type: "people",
          iconBg: "bg-slate-100 dark:bg-slate-700",
          iconColor: "text-slate-500",
          icon: "fa-user",
          title: userName,
          description: `${member.role || t("searchPage.labels.member")} · ${userEmail}`,
          tags: [t("searchPage.labels.teamMember"), member.role].filter(Boolean),
          targetUrl: "/settings/members",
        });
      }
    });
  }

  return list;
}

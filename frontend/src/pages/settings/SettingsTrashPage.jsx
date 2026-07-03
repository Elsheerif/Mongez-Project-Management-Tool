import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAppContext } from "../AppContext";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import { buildSettingsPath } from "./settingsPath";
import RestrictedAccessCard from "../../components/settings/RestrictedAccessCard";
import trashService from "../../services/api/trashService";
import { getErrorMessage } from "../../utils/errorMessage";

const FILTERS = ["all", "board", "task", "workflow"];

function flattenTrashItems(data) {
  if (!data) return [];
  return [
    ...(data.boards || []).map((item) => ({ ...item, type: "board" })),
    ...(data.tasks || []).map((item) => ({ ...item, type: "task" })),
    ...(data.workflows || []).map((item) => ({ ...item, type: "workflow" })),
  ].sort((a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime());
}

function TrashTypeIcon({ type }) {
  if (type === "board") return <i className="fa-solid fa-table-columns text-sky-500" aria-hidden="true" />;
  if (type === "task") return <i className="fa-solid fa-list-check text-emerald-500" aria-hidden="true" />;
  return <i className="fa-solid fa-route text-violet-500" aria-hidden="true" />;
}

export default function SettingsTrashPage({ setPath }) {
  const { t, i18n } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const { activeSpace, activeSpaceId, flags, role, refreshApp } = useAppContext();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const trashQuery = useQuery({
    queryKey: ["settings", "trash", activeSpaceId],
    queryFn: () => trashService.getTrashItems(activeSpaceId),
    enabled: Boolean(activeSpaceId && flags?.canAccessTrash),
  });

  const restoreMutation = useMutation({
    mutationFn: (itemId) => trashService.restoreTrashItem(itemId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["settings", "trash", activeSpaceId] }),
        refreshApp?.(),
      ]);
      setMessage(t("trash.success.restored"));
    },
  });

  const purgeMutation = useMutation({
    mutationFn: (itemId) => trashService.purgeTrashItem(itemId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["settings", "trash", activeSpaceId] });
      setMessage(t("trash.success.purged"));
    },
  });

  const items = useMemo(() => flattenTrashItems(trashQuery.data), [trashQuery.data]);
  const filteredItems = useMemo(
    () => (filter === "all" ? items : items.filter((item) => item.type === filter)),
    [filter, items],
  );

  const locale = i18n.language?.startsWith("ar") ? "ar-EG" : "en-US";
  const canPurge = Boolean(flags?.isOwner || flags?.isAdmin);

  useEffect(() => {
    setPath?.(buildSettingsPath(t, t("trash.breadcrumb"), "/settings/trash"));
  }, [setPath, t]);

  if (!flags?.canAccessTrash) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-6 animate-fadeIn" dir={isRTL ? "rtl" : "ltr"}>
        <RestrictedAccessCard role={role} title={t("trash.restricted.title")} description={t("trash.restricted.description")} />
      </div>
    );
  }

  const handleRestore = async (item) => {
    setBusyId(`restore-${item.id}`);
    setError("");
    setMessage("");
    try {
      await restoreMutation.mutateAsync(item.id);
    } catch (requestError) {
      setError(getErrorMessage(requestError, t("trash.errors.restoreFailed")));
    } finally {
      setBusyId("");
    }
  };

  const handlePurge = async (item) => {
    if (!window.confirm(t("trash.confirm.purge", { name: item.name || item.identifier }))) {
      return;
    }

    setBusyId(`purge-${item.id}`);
    setError("");
    setMessage("");
    try {
      await purgeMutation.mutateAsync(item.id);
    } catch (requestError) {
      setError(getErrorMessage(requestError, t("trash.errors.purgeFailed")));
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-6 animate-fadeIn" dir={isRTL ? "rtl" : "ltr"}>
      <div className={`mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between ${isRTL ? "lg:flex-row-reverse" : ""}`}>
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.24em] text-sky-500">{t("trash.eyebrow")}</p>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-50">{t("trash.title")}</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            {t("trash.description", { workspace: activeSpace?.name || t("common.workspace") })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => trashQuery.refetch()}
          disabled={trashQuery.isFetching}
          className="min-h-11 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:border-sky-200 hover:text-sky-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          {trashQuery.isFetching ? t("trash.refreshing") : t("trash.refresh")}
        </button>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`min-h-11 rounded-full px-4 py-2 text-sm font-bold transition ${
              filter === value
                ? "bg-sky-500 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:border-sky-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {t(`trash.filters.${value}`)}
          </button>
        ))}
      </div>

      {error ? (
        <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      ) : null}

      {message ? (
        <div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          {message}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {trashQuery.isLoading ? (
          <div className="space-y-3 p-5" role="status" aria-label={t("common.loading")}>
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        ) : filteredItems.length ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredItems.map((item) => {
              const deletedAt = item.deletedAt
                ? new Date(item.deletedAt).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })
                : "";
              const isBusy = busyId === `restore-${item.id}` || busyId === `purge-${item.id}`;

              return (
                <div key={`${item.type}-${item.id}`} className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className={`flex items-start gap-3 ${isRTL ? "flex-row-reverse" : ""}`}>
                    <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-50 dark:bg-slate-950">
                      <TrashTypeIcon type={item.type} />
                    </span>
                    <div>
                      <div className={`flex flex-wrap items-center gap-2 ${isRTL ? "flex-row-reverse" : ""}`}>
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
                          {item.identifier ? `${item.identifier} · ` : ""}
                          {item.name}
                        </p>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                          {t(`trash.types.${item.type}`)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {item.departmentName ? `${item.departmentName} · ` : ""}
                        {item.boardName ? `${item.boardName} · ` : ""}
                        {t("trash.deletedAt", { date: deletedAt })}
                      </p>
                    </div>
                  </div>

                  <div className={`flex flex-wrap gap-2 ${isRTL ? "justify-end" : ""}`}>
                    <button
                      type="button"
                      onClick={() => void handleRestore(item)}
                      disabled={isBusy}
                      className="min-h-11 rounded-2xl border border-emerald-200 px-4 py-2 text-sm font-bold text-emerald-700 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-emerald-500/30 dark:text-emerald-300"
                    >
                      {busyId === `restore-${item.id}` ? t("trash.restoring") : t("trash.restore")}
                    </button>
                    {canPurge ? (
                      <button
                        type="button"
                        onClick={() => void handlePurge(item)}
                        disabled={isBusy}
                        className="min-h-11 rounded-2xl border border-rose-200 px-4 py-2 text-sm font-bold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-rose-500/30 dark:text-rose-300"
                      >
                        {busyId === `purge-${item.id}` ? t("trash.purging") : t("trash.purge")}
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <i className="fa-solid fa-trash-can text-xl" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("trash.empty.title")}</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">{t("trash.empty.description")}</p>
          </div>
        )}
      </section>
    </div>
  );
}

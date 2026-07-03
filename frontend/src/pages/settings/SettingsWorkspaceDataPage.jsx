import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { useAppContext } from "../AppContext";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import { buildSettingsPath } from "./settingsPath";
import RestrictedAccessCard from "../../components/settings/RestrictedAccessCard";
import { requestWorkspaceExport } from "../../services/api/spacesService";
import { getErrorMessage } from "../../utils/errorMessage";

export default function SettingsWorkspaceDataPage({ setPath }) {
  const { t } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const { activeSpace, activeSpaceId, flags, role } = useAppContext();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const exportMutation = useMutation({
    mutationFn: () => requestWorkspaceExport(activeSpaceId),
    onSuccess: (data) => {
      setSuccess(data?.message || t("workspaceData.success.exportStarted"));
      setError("");
    },
    onError: (requestError) => {
      setError(getErrorMessage(requestError, t("workspaceData.errors.exportFailed")));
      setSuccess("");
    },
  });

  useEffect(() => {
    setPath?.(buildSettingsPath(t, t("workspaceData.breadcrumb"), "/settings/workspace-data"));
  }, [setPath, t]);

  if (!flags?.canExportWorkspace) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-6 animate-fadeIn" dir={isRTL ? "rtl" : "ltr"}>
        <RestrictedAccessCard
          role={role}
          title={t("workspaceData.restricted.title")}
          description={t("workspaceData.restricted.description")}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-6 animate-fadeIn" dir={isRTL ? "rtl" : "ltr"}>
      <div className="mb-7">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.24em] text-sky-500">{t("workspaceData.eyebrow")}</p>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-50">{t("workspaceData.title")}</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
          {t("workspaceData.description", { workspace: activeSpace?.name || t("common.workspace") })}
        </p>
      </div>

      {error ? (
        <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      ) : null}

      {success ? (
        <div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          {success}
        </div>
      ) : null}

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300">
            <i className="fa-solid fa-file-export text-lg" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-black text-slate-900 dark:text-slate-50">{t("workspaceData.export.title")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{t("workspaceData.export.description")}</p>
            <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <i className="fa-solid fa-circle-check mt-0.5 text-emerald-500" aria-hidden="true" />
                {t("workspaceData.export.points.background")}
              </li>
              <li className="flex items-start gap-2">
                <i className="fa-solid fa-circle-check mt-0.5 text-emerald-500" aria-hidden="true" />
                {t("workspaceData.export.points.notification")}
              </li>
              <li className="flex items-start gap-2">
                <i className="fa-solid fa-circle-check mt-0.5 text-emerald-500" aria-hidden="true" />
                {t("workspaceData.export.points.admins")}
              </li>
            </ul>
            <button
              type="button"
              onClick={() => exportMutation.mutate()}
              disabled={!activeSpaceId || exportMutation.isPending}
              className="mt-6 min-h-11 rounded-2xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {exportMutation.isPending ? t("workspaceData.export.requesting") : t("workspaceData.export.request")}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

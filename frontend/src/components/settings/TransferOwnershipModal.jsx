import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import { getMemberRole, normalizeRole } from "../../lib/permissions";

function getMemberName(member) {
  return member?.user?.name || member?.user?.email || member?.email || "";
}

export default function TransferOwnershipModal({ open, onClose, workspaceName, members, currentUserId, onConfirm, busy = false }) {
  const { t } = useTranslation();
  const { dir } = useLocaleDirection();
  const [targetUserId, setTargetUserId] = useState("");
  const [confirmName, setConfirmName] = useState("");
  const [error, setError] = useState("");

  const candidates = useMemo(
    () =>
      (members || []).filter((member) => {
        const role = normalizeRole(getMemberRole(member));
        const userId = member?.user?.id || member?.userId;
        return userId && userId !== currentUserId && role !== "OWNER";
      }),
    [currentUserId, members],
  );

  if (!open) {
    return null;
  }

  const canSubmit =
    targetUserId &&
    confirmName.trim().toLowerCase() === String(workspaceName || "").trim().toLowerCase() &&
    !busy;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!targetUserId) {
      setError(t("members.transfer.errors.selectMember"));
      return;
    }

    if (!canSubmit) {
      setError(t("members.transfer.errors.confirmName"));
      return;
    }

    try {
      await onConfirm(targetUserId);
    } catch (requestError) {
      setError(requestError?.message || t("members.transfer.errors.failed"));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm" dir={dir}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transfer-ownership-title"
        className="w-full max-w-lg rounded-[28px] border border-slate-100 bg-white p-6 shadow-2xl dark:border-slate-700/50 dark:bg-slate-800"
      >
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-700/50">
          <div>
            <h3 id="transfer-ownership-title" className="text-lg font-black text-slate-900 dark:text-white">
              {t("members.transfer.title")}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {t("members.transfer.description")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={t("common.close")}
            className="min-h-11 min-w-11 rounded-xl p-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-100">
            <div className="flex items-start gap-2">
              <i className="fa-solid fa-triangle-exclamation mt-0.5 text-amber-600" aria-hidden="true" />
              <p>{t("members.transfer.warning")}</p>
            </div>
          </div>

          <div>
            <label htmlFor="transfer-target" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
              {t("members.transfer.newOwnerLabel")}
            </label>
            <select
              id="transfer-target"
              value={targetUserId}
              onChange={(event) => setTargetUserId(event.target.value)}
              disabled={busy}
              className="w-full min-h-11 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-sky-400 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="">{t("members.transfer.selectMember")}</option>
              {candidates.map((member) => {
                const userId = member?.user?.id || member?.userId;
                return (
                  <option key={userId} value={userId}>
                    {getMemberName(member)} · {t(`members.roles.${normalizeRole(getMemberRole(member))}`)}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label htmlFor="transfer-confirm" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
              {t("members.transfer.confirmLabel", { workspace: workspaceName })}
            </label>
            <input
              id="transfer-confirm"
              type="text"
              value={confirmName}
              onChange={(event) => setConfirmName(event.target.value)}
              disabled={busy}
              placeholder={workspaceName}
              className="w-full min-h-11 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-sky-400 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{t("members.transfer.confirmHint")}</p>
          </div>

          {error ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="min-h-11 rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="min-h-11 rounded-2xl bg-rose-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? t("members.transfer.submitting") : t("members.transfer.submit")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

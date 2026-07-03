import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ADMIN_INVITE_ROLE_OPTIONS, HEAD_INVITE_ROLE_OPTIONS, normalizeRole } from "../../lib/permissions";

function getAssignableRoles(currentRole, inviteRoleOptions) {
  if (currentRole === "HEAD") {
    return HEAD_INVITE_ROLE_OPTIONS;
  }

  if (currentRole === "ADMIN") {
    return inviteRoleOptions.filter((role) => role !== "OWNER");
  }

  if (currentRole === "OWNER") {
    return ADMIN_INVITE_ROLE_OPTIONS;
  }

  return inviteRoleOptions;
}

export default function MemberRoleEditor({
  member,
  currentRole,
  inviteRoleOptions,
  departments,
  disabled = false,
  busy = false,
  restrictionHint = "",
  onSave,
}) {
  const { t } = useTranslation();
  const memberRole = normalizeRole(member?.role?.name || member?.role);
  const [open, setOpen] = useState(false);
  const [nextRole, setNextRole] = useState(memberRole);
  const [departmentId, setDepartmentId] = useState(member?.departmentId || "");
  const [error, setError] = useState("");

  const roleOptions = useMemo(
    () => getAssignableRoles(currentRole, inviteRoleOptions),
    [currentRole, inviteRoleOptions],
  );

  useEffect(() => {
    if (!open) {
      setNextRole(memberRole);
      setDepartmentId(member?.departmentId || "");
      setError("");
    }
  }, [member?.departmentId, memberRole, open]);

  const handleSave = async () => {
    if (nextRole === "HEAD" && !departmentId) {
      setError(t("members.errors.departmentRequired"));
      return;
    }

    setError("");
    await onSave({
      role: nextRole,
      departmentId: nextRole === "HEAD" ? departmentId : null,
    });
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        type="button"
        disabled={disabled || busy}
        onClick={() => setOpen(true)}
        title={restrictionHint || undefined}
        className="min-h-11 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none transition hover:border-sky-300 hover:text-sky-700 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:ring-sky-900/40"
        aria-label={t("members.labels.changeRoleAria", { name: member?.user?.name || member?.user?.email })}
      >
        {busy ? t("members.labels.savingRole") : formatRoleLabel(t, memberRole)}
      </button>
    );
  }

  return (
    <div className="w-full min-w-[220px] max-w-[280px] rounded-2xl border border-sky-100 bg-sky-50/60 p-3 shadow-sm dark:border-sky-900/40 dark:bg-sky-950/20">
      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {t("members.labels.roleLabel")}
      </label>
      <select
        value={nextRole}
        onChange={(event) => setNextRole(event.target.value)}
        disabled={busy}
        className="mb-3 w-full min-h-11 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none transition focus:border-sky-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
      >
        {roleOptions.map((option) => (
          <option key={option} value={option}>
            {formatRoleLabel(t, option)}
          </option>
        ))}
        {memberRole === "OWNER" ? <option value="OWNER">{formatRoleLabel(t, "OWNER")}</option> : null}
      </select>

      {nextRole === "HEAD" ? (
        <>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t("members.labels.departmentLabel")}
          </label>
          <select
            value={departmentId}
            onChange={(event) => setDepartmentId(event.target.value)}
            disabled={busy}
            className="mb-3 w-full min-h-11 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none transition focus:border-sky-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="">{t("members.labels.selectDepartment")}</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </>
      ) : null}

      {error ? <p className="mb-2 text-xs font-medium text-rose-600">{error}</p> : null}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={busy}
          className="min-h-11 flex-1 rounded-xl bg-sky-500 px-3 py-2 text-sm font-bold text-white transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? t("members.labels.savingRole") : t("common.save")}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          disabled={busy}
          className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
        >
          {t("common.cancel")}
        </button>
      </div>
    </div>
  );
}

function formatRoleLabel(t, role) {
  return t(`members.roles.${String(role || "MEMBER").toUpperCase()}`, { defaultValue: role });
}

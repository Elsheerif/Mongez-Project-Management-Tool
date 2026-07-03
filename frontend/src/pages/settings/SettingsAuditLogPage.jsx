import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import AuditLogPage from "../audit-log/AuditLogPage";
import RestrictedAccessCard from "../../components/settings/RestrictedAccessCard";
import { useAppContext } from "../AppContext";

const auditPath = [
  { name: "Settings", color: "text-slate-400", ref: "/settings" },
  { name: "Audit Log", color: "text-slate-800", ref: "/settings/audit-log" },
];

export default function SettingsAuditLogPage({ setPath }) {
  const { t } = useTranslation();
  const { flags, role } = useAppContext();

  useEffect(() => {
    setPath?.(auditPath);
  }, [setPath]);

  if (!flags?.canReadAudit) {
    return (
      <div className="animate-fadeIn p-6">
        <RestrictedAccessCard
          role={role}
          title={t("permissions.restricted.auditTitle")}
          description={t("permissions.restricted.audit")}
        />
      </div>
    );
  }

  return (
    <div className="animate-fadeIn">
      {flags?.isHead ? (
        <div
          role="status"
          className="mx-6 mt-6 flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm text-sky-900 dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-sky-100"
        >
          <i className="fa-solid fa-building text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <span>{t("permissions.audit.departmentScope")}</span>
        </div>
      ) : null}
      <AuditLogPage workspaceScope />
    </div>
  );
}

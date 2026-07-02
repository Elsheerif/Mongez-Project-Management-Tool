import { useEffect } from "react";
import AuditLogPage from "../audit-log/AuditLogPage";

const auditPath = [
  { name: "Settings", color: "text-slate-400", ref: "/settings" },
  { name: "Audit Log", color: "text-slate-800", ref: "/settings/audit-log" },
];

export default function SettingsAuditLogPage({ setPath }) {
  useEffect(() => {
    setPath?.(auditPath);
  }, [setPath]);

  return (
    <div className="animate-fadeIn">
      <AuditLogPage />
    </div>
  );
}

import { useTranslation } from "react-i18next";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import { normalizeRole } from "../../lib/permissions";

const ROLE_STYLES = {
  OWNER: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  ADMIN: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300",
  HEAD: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300",
  MEMBER: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  VIEWER: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
};

const ROLE_ICONS = {
  OWNER: "fa-crown",
  ADMIN: "fa-user-shield",
  HEAD: "fa-sitemap",
  MEMBER: "fa-user",
  VIEWER: "fa-eye",
};

const RoleBadge = ({ role, className = "" }) => {
  const { t } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const normalizedRole = normalizeRole(role);

  if (!normalizedRole) {
    return null;
  }

  const style = ROLE_STYLES[normalizedRole] || ROLE_STYLES.MEMBER;
  const icon = ROLE_ICONS[normalizedRole] || ROLE_ICONS.MEMBER;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${style} ${className}`}
    >
      <i className={`fa-solid ${icon} text-[10px]`} aria-hidden="true" />
      {t(`members.roles.${normalizedRole}`, { defaultValue: normalizedRole })}
    </span>
  );
};

export default RoleBadge;

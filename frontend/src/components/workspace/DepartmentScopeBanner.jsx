import { useTranslation } from "react-i18next";
import { useAppContext } from "../../pages/AppContext";

const DepartmentScopeBanner = ({ className = "" }) => {
  const { t } = useTranslation();
  const { flags, activeDepartments, capabilities } = useAppContext();
  const scopedDepartmentId = capabilities?.departmentId || flags?.scopedDepartmentId;

  if (!flags?.isHead || !scopedDepartmentId) {
    return null;
  }

  const departmentName =
    activeDepartments.find((department) => department.id === scopedDepartmentId)?.name ||
    t("permissions.departmentScope.fallback");

  return (
    <div
      role="status"
      className={`flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm text-sky-900 dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-sky-100 ${className}`}
    >
      <i className="fa-solid fa-building text-sky-600 dark:text-sky-400" aria-hidden="true" />
      <span>{t("permissions.departmentScope.banner", { department: departmentName })}</span>
    </div>
  );
};

export default DepartmentScopeBanner;

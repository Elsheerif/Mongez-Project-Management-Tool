import { useTranslation } from "react-i18next";

const ReadOnlyBanner = ({ className = "" }) => {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      className={`flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-100 ${className}`}
    >
      <i className="fa-solid fa-eye text-amber-600 dark:text-amber-400" aria-hidden="true" />
      <span>{t("permissions.readOnly.banner")}</span>
    </div>
  );
};

export default ReadOnlyBanner;

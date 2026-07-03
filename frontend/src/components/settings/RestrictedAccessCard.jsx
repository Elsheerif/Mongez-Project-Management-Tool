import { useTranslation } from "react-i18next";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";

const RestrictedAccessCard = ({ title, description, role }) => {
  const { t } = useTranslation();
  const { isRTL } = useLocaleDirection();

  return (
    <div
      className={`rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-100 ${isRTL ? "text-right" : "text-left"}`}
      role="status"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300">
          <i className="fa-solid fa-lock text-sm" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-amber-950 dark:text-amber-50">
            {title || t("permissions.restricted.title")}
          </p>
          <p className="mt-1 leading-relaxed text-amber-800 dark:text-amber-200/90">
            {description || t("permissions.restricted.description")}
          </p>
          {role ? (
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
              {t("permissions.restricted.currentRole", {
                role: t(`members.roles.${role}`, { defaultValue: role }),
              })}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default RestrictedAccessCard;

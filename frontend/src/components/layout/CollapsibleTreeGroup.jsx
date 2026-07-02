import { NavLink } from "react-router";
import { useTranslation } from "react-i18next";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";

const CollapsibleTreeGroup = ({
  label,
  to = "/spaces",
  active = false,
  badge = "",
  expanded = true,
  onToggle,
  onNavigate,
  children,
}) => {
  const { t } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const chevronIcon = expanded ? "fa-chevron-down" : isRTL ? "fa-chevron-left" : "fa-chevron-right";
  const toggleLabel = expanded ? t("layout.collapseDepartment") : t("layout.expandDepartment");

  return (
    <div className="collapsible-tree-group">
      <div
        className={`mb-0.5 flex items-center gap-0.5 rounded-lg transition-all duration-150 ${
          active ? "bg-sky-50 dark:bg-sky-900/20" : "hover:bg-slate-100 dark:hover:bg-slate-700/60"
        }`}
      >
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onToggle?.();
          }}
          className="collapsible-tree-toggle inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
          aria-expanded={expanded}
          aria-label={toggleLabel}
        >
          <i className={`fa-solid ${chevronIcon} text-[10px]`} />
        </button>

        <NavLink
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `min-w-0 flex-1 truncate rounded-lg px-1 py-1.5 text-[13px] transition-all duration-150 ${
              active || isActive
                ? "font-semibold text-sky-700 dark:text-sky-300"
                : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            }`
          }
        >
          <span className="flex items-center gap-2">
            <i className="fa-regular fa-folder text-[11px] text-slate-400" />
            <span className="truncate">{label}</span>
            {badge ? (
              <span className={`text-[10px] text-slate-400 ${isRTL ? "mr-auto" : "ml-auto"}`}>{badge}</span>
            ) : null}
          </span>
        </NavLink>
      </div>

      {expanded && children ? (
        <div className={`${isRTL ? "mr-2 border-r pr-1" : "ml-2 border-l pl-1"} border-slate-200 dark:border-slate-700`}>
          {children}
        </div>
      ) : null}
    </div>
  );
};

export default CollapsibleTreeGroup;

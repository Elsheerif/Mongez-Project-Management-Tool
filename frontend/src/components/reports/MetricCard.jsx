import TrendBadge from "./TrendBadge";
import useLocaleDirection from "../../hooks/useLocaleDirection";

const MetricCard = ({ metric }) => {
  const { dir, isRtl } = useLocaleDirection();
  const { title, value, unit, icon, trend, accentColor, iconBg, iconColor } = metric;

  return (
    <article
      className="relative min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700 dark:bg-slate-800 sm:p-5"
      aria-label={`${title}: ${value}${unit ?? ""}`}
      dir={dir}
    >
      <div
        className={`absolute top-0 ${isRtl ? "right-0 rounded-r-xl" : "left-0 rounded-l-xl"} w-1 h-full`}
        style={{ background: accentColor }}
        aria-hidden="true"
      />

      <div className="min-w-0 pl-1">
        {/* Header */}
        <div className="mb-3 flex items-start justify-between gap-3">
          <p className="min-w-0 break-words text-[13px] font-semibold text-slate-500 dark:text-slate-400">{title}</p>
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[14px] ${iconBg} ${iconColor}`}>
            <i className={`fa-solid ${icon}`} aria-hidden="true" />
          </div>
        </div>

        {/* Value */}
        <div className="mb-2 flex flex-wrap items-baseline gap-2">
          <span className="break-words text-[28px] font-extrabold leading-none tracking-tight text-slate-900 dark:text-slate-50 sm:text-[32px]">
            {value}
          </span>
          {unit && (
            <span className="text-[16px] font-semibold text-slate-400">{unit}</span>
          )}
        </div>

        {/* Trend */}
        {trend ? (
          <TrendBadge
            direction={trend.direction}
            label={trend.label}
            isPositive={trend.isPositive}
          />
        ) : (
          <div className="h-5"></div>
        )}
      </div>
    </article>
  );
}

export default MetricCard

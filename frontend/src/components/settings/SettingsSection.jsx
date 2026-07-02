
const SettingsSection = ({ title, icon, iconColor = "text-sky-500", danger = false, children }) => {
  return (
      <section
        className={`mb-6 rounded-[28px] border p-6 shadow-sm ${
          danger
            ? "border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-900/10"
            : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        }`}
        aria-label={title}
      >
        <h2
          className={`mb-5 flex items-center gap-3 text-base font-black ${
            danger ? "text-red-500" : "text-slate-800 dark:text-slate-100"
          }`}
        >
          <span className={`grid h-9 w-9 place-items-center rounded-2xl ${danger ? "bg-red-100 text-red-500 dark:bg-red-500/10" : "bg-sky-50 dark:bg-sky-500/10"}`}>
            <i className={`${icon} text-[14px] ${danger ? "text-red-500" : iconColor}`} aria-hidden="true" />
          </span>
          {title}
        </h2>
        {children}
      </section>
    );
}

export default SettingsSection

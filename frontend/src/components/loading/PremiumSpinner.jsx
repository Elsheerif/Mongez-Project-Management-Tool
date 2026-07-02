export default function PremiumSpinner({ label, fullScreen = false }) {
  const shellClassName = fullScreen
    ? "min-h-screen bg-slate-50 dark:bg-slate-950"
    : "min-h-[40vh]";

  return (
    <div className={`flex items-center justify-center px-6 py-10 ${shellClassName}`}>
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-slate-200 dark:border-slate-800" />
          <div className="absolute inset-[5px] rounded-full border-2 border-transparent border-t-sky-500 border-r-sky-300/80 animate-spin dark:border-t-sky-400 dark:border-r-sky-500/70" />
          <div className="absolute inset-[14px] rounded-full border border-slate-200/80 dark:border-slate-700/80" />
          <div className="h-2.5 w-2.5 rounded-full bg-sky-500 shadow-[0_0_18px_rgba(14,165,233,0.35)] dark:bg-sky-400 dark:shadow-[0_0_20px_rgba(56,189,248,0.4)]" />
        </div>
        <div className="text-center">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {label}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Wait a minute ...
          </p>
        </div>
      </div>
    </div>
  );
}

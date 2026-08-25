
const StatCard = ({ value, label, color }) => {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700 dark:bg-slate-800 sm:p-4">
      <div className={`break-words text-[24px] font-extrabold tracking-tight sm:text-[28px] ${color}`}>{value}</div>
      <div className="mt-0.5 break-words text-[11px] font-medium text-slate-400 dark:text-slate-500">{label}</div>
    </div>
  );
}

export default StatCard

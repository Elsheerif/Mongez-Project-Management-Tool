
const ToolbarBtn = ({ icon, title, children }) => {
  return (
    <button
      title={title}
      className="flex h-[30px] w-[30px] items-center justify-center rounded-md text-[13px] text-slate-400 transition-all duration-150 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-300"
      aria-label={title}
    >
      {children ?? <i className={`fa-solid ${icon}`} />}
    </button>
  )
}

export default ToolbarBtn

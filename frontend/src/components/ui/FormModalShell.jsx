import { useTranslation } from "react-i18next";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import { createPortal } from "react-dom";

export default function FormModalShell({
  title,
  titleId = "modal-title",
  closeLabel,
  onClose,
  children,
  maxWidthClass = "max-w-md",
}) {
  const { t } = useTranslation();
  const { dir, isRTL } = useLocaleDirection();

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      dir={dir}
    >
      <div className={`relative max-h-[calc(100dvh-1rem)] w-full ${maxWidthClass} overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl animate-fadeIn dark:border-slate-800 dark:bg-slate-950 sm:rounded-2xl ${isRTL ? "text-right" : "text-left"}`}>
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 to-indigo-500" />

        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 pb-4 pt-5 dark:border-slate-900 sm:px-6 sm:pt-6">
          <h2 id={titleId} className="min-w-0 break-words text-[18px] font-bold tracking-tight text-slate-800 dark:text-slate-100">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-600 dark:hover:bg-slate-900 dark:hover:text-slate-200"
            aria-label={closeLabel || t("common.close")}
          >
            <i className="fa-solid fa-xmark text-[16px]" />
          </button>
        </div>

        {children}
      </div>
    </div>,
    document.body
  );
}

export function ModalActionRow({ children }) {
  const { isRTL } = useLocaleDirection();

  return (
    <div className={`grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 dark:border-slate-900 sm:flex sm:justify-end ${isRTL ? "sm:flex-row-reverse" : ""}`}>
      {children}
    </div>
  );
}

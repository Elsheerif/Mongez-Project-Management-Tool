import { useTranslation } from "react-i18next";
import { createColumnSchema } from '../../schemas/boardValidationSchemas';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import useLocaleDirection from '../../hooks/useLocaleDirection';

const CreateColumnModal = ({ onSubmit, onClose }) => {
    const { t } = useTranslation();
    const { dir } = useLocaleDirection();

    const {
                register,
                handleSubmit,
                formState: { errors, isSubmitting },
                reset,
              } = useForm({
                resolver: zodResolver(createColumnSchema),
                defaultValues: {
                    name:"",
                    color:"",
                    wipLimit:20,
                    position:0
                },
              });
            
            const handleFormSubmit = async(data)=>{
                data.wipLimit = Number.parseInt(data.wipLimit);
                data.position = Number.parseInt(data.position);
                try {
              await onSubmit(data);
              reset();
            } catch (err) {
              console.error("Form submission failed:", err);
            }
                
                
            }
            const handleInvalidSubmit = (valErrors)=>{
                console.warn("CreateColumnModal handleSubmit validation FAILED:", valErrors);
                
            }
  return (
    <div 
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-3 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      dir={dir}
    >
      <div className="relative max-h-[92dvh] w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-fadeIn dark:border-slate-800 dark:bg-slate-950">
        {/* Top subtle decorative gradient */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 to-indigo-500" />

        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 pb-4 pt-6 dark:border-slate-900 sm:px-6">
          <h2 id="modal-title" className="text-[18px] font-bold tracking-tight text-slate-800 dark:text-slate-100">
            {t("kanbanPage.createColumn")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-lg transition-colors cursor-pointer"
            aria-label={t("kanbanPage.closeDialog")}
          >
            <i className="fa-solid fa-xmark text-[16px]" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit(handleFormSubmit, handleInvalidSubmit)} className="max-h-[calc(92dvh-80px)] space-y-4 overflow-y-auto p-4 global-scrollbar sm:p-6">
          
          {/* Name input */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5" htmlFor="space-name">
              {t("kanbanPage.name")}
            </label>
            <input
              id="space-name"
              type="text"
              placeholder={t("kanbanPage.namePlaceholder")}
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-transparent focus:ring-2 focus:ring-sky-400 focus:border-transparent outline-none transition-all text-sm
                ${errors.name ? 'border-red-500 dark:border-red-900/50' : 'border-slate-200 dark:border-slate-800'}`}
              {...register('name')}
            />
            {errors.name && (
              <p className="text-xs text-red-500 dark:text-red-400 mt-1.5 font-medium flex items-center gap-1.5">
                <i className="fa-solid fa-circle-exclamation text-[10px]" /> {errors.name.message}
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5" htmlFor="space-name">
              {t("kanbanPage.color")}
            </label>
            <div className="flex items-center gap-3">
            <input
                id="department-color"
                type="color"
                className={`w-12 h-10 rounded-xl border cursor-pointer bg-transparent outline-none transition-all
                ${errors.color ? 'border-red-500' : 'border-slate-200 dark:border-slate-800'}`}
                {...register('color')}
            />
            <span className="text-sm text-slate-500">{t("kanbanPage.colorHint")}</span>
            </div>
            {errors.color && (
              <p className="text-xs text-red-500 dark:text-red-400 mt-1.5 font-medium flex items-center gap-1.5">
                <i className="fa-solid fa-circle-exclamation text-[10px]" /> {errors.color.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5" htmlFor="space-name">
              {t("kanbanPage.wipLimit")}
            </label>
            <input
              id="space-name"
              type="number"
              placeholder="20"
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-transparent focus:ring-2 focus:ring-sky-400 focus:border-transparent outline-none transition-all text-sm
                ${errors.wipLimit ? 'border-red-500 dark:border-red-900/50' : 'border-slate-200 dark:border-slate-800'}`}
              {...register('wipLimit', { valueAsNumber: true })}
            />
            {errors.wipLimit && (
              <p className="text-xs text-red-500 dark:text-red-400 mt-1.5 font-medium flex items-center gap-1.5">
                <i className="fa-solid fa-circle-exclamation text-[10px]" /> {errors.wipLimit.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5" htmlFor="space-name">
              {t("kanbanPage.position")}
            </label>
            <input
              id="space-name"
              type="number"
              placeholder="0"
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-transparent focus:ring-2 focus:ring-sky-400 focus:border-transparent outline-none transition-all text-sm
                ${errors.position ? 'border-red-500 dark:border-red-900/50' : 'border-slate-200 dark:border-slate-800'}`}
              {...register('position', { valueAsNumber: true })}
            />
            {errors.position && (
              <p className="text-xs text-red-500 dark:text-red-400 mt-1.5 font-medium flex items-center gap-1.5">
                <i className="fa-solid fa-circle-exclamation text-[10px]" /> {errors.position.message}
              </p>
            )}
          </div>
           
          

          {/* Prefix input (Only editable during creation) */}
          

          {/* Modal Actions */}
          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 dark:border-slate-900 sm:flex sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-900"
            >
              {t("kanbanPage.cancel")}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              onClick={() => console.log("CreateColumnModal Submit button was clicked directly! isSubmitting:", isSubmitting)}
              className="flex min-h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-4 py-2 text-sm font-semibold text-white transition-all duration-200 hover:shadow-md cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {t("kanbanPage.creating")}
                </>
              ) : (
                t("kanbanPage.createColumnButton")
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}

export default CreateColumnModal

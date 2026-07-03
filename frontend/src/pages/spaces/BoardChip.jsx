import { useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { useArchiveBoard } from "../../hooks/api/useBoards";
import { useToast } from "../../context/ToastContext";
import { getErrorMessage } from "../../utils/errorMessage";

const BoardChip = ({ board, canManageStructure = false }) => {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const archiveBoard = useArchiveBoard();
  const toast = useToast();
  const isArchived = board.isArchived || board.archived;
  const name = board.name || board.label || t("spacesPage.untitledBoard");

  const handleArchive = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    setMenuOpen(false);

    const confirmed = window.confirm(t("spacesPage.deleteBoardConfirm", { name }));
    if (!confirmed) return;

    try {
      await archiveBoard.mutateAsync(board.id);
      toast.success(t("spacesPage.boardArchived"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("spacesPage.archiveBoardFailed")));
    }
  };

  if (isArchived) {
    return (
      <span className="flex cursor-default select-none items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] font-medium text-slate-400 line-through opacity-60 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-500">
        <i className={`fa-solid ${board.icon || "fa-table-columns"} text-[11px]`} aria-hidden="true" />
        {name}
        <span className="sr-only">({t("spacesPage.archived")})</span>
      </span>
    );
  }

  return (
    <div className="relative inline-flex items-center">
      <Link
        to={`/board/${board.id}/kanban`}
        className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] font-medium text-slate-700 transition-all duration-150 hover:border-sky-400 hover:bg-sky-50/50 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:bg-sky-900/20 dark:hover:text-sky-400"
      >
        <i className={`fa-solid ${board.icon || "fa-table-columns"} text-[11px] text-slate-400`} aria-hidden="true" />
        {name}
      </Link>

      {canManageStructure ? (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setMenuOpen((value) => !value);
            }}
            className="ml-1 flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            aria-label={t("spacesPage.boardActionsAria", { name })}
          >
            <i className="fa-solid fa-ellipsis-vertical text-[10px]" />
          </button>

          {menuOpen ? (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
              <div className="absolute top-full z-50 mt-1 min-w-[140px] rounded-lg border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={handleArchive}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  <i className="fa-solid fa-trash-can" />
                  {t("spacesPage.archiveBoard")}
                </button>
              </div>
            </>
          ) : null}
        </>
      ) : null}
    </div>
  );
};

export default BoardChip;

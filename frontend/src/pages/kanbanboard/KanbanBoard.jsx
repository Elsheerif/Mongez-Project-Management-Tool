import { useEffect, useState } from 'react';
import { useTranslation } from "react-i18next";
import ViewTabs from '../home/viewtabs/ViewTabs';
import Toolbar from '../home/toolbar/Toolbar';
import Board from './Board';
import TaskBoardSkeleton from '../../components/loading/TaskBoardSkeleton';
import { useParams } from 'react-router';
import { useBoard } from '../../hooks/api/useBoards';
import useLocaleDirection from '../../hooks/useLocaleDirection';
import { useAppContext } from '../../pages/AppContext';
import ReadOnlyBanner from '../../components/workspace/ReadOnlyBanner';
import { isTaskReadOnly } from '../../lib/workspaceAccess';


const KanbanBoard = ({setPath}) => {
  const { t } = useTranslation();
  const { dir, isRtl } = useLocaleDirection();
  const [activeTab, setActiveTab] = useState("board");
  const {boardId} = useParams();
  const { activeSpace, setActiveBoard, flags } = useAppContext();
  const readOnly = isTaskReadOnly(flags);

  // Keep AppContext in sync with the board shown in the URL
  useEffect(() => {
    if (boardId) {
      setActiveBoard(boardId);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardId]);

  const {data: boardData, isLoading: boardLoading, isError: boardError, error, refetch} = useBoard(boardId);
  const {columns} = boardData || {columns: []};

  useEffect(() => {
    setPath([
      {
        name: activeSpace?.name || t("common.workspace"),
        color: "text-slate-400",
        ref: "",
      },
      {
        name: boardData?.department?.name || t("kanbanPage.breadcrumb"),
        color: "text-red-500",
        ref: "",
      },
      {
        name: boardData?.name || t("kanbanPage.breadcrumb"),
        color: "text-slate-800",
        ref: "",
      },
    ]);
  }, [activeSpace?.name, boardData?.department?.name, boardData?.name, setPath, t]);

  // ── Loading State ──
  if (boardLoading) {
    return (
      <div className={`flex flex-col h-full overflow-hidden ${isRtl ? "text-right" : "text-left"}`} dir={dir}>
        <ViewTabs activeTab={activeTab} onTabChange={setActiveTab} />
        <Toolbar />
        <TaskBoardSkeleton />
      </div>
    );
  }

  // ── Error State ──
  if (boardError) {
    const status = error?.response?.status;
    const message =
      status === 404
        ? t("kanbanPage.boardMissing")
        : status === 403
          ? t("kanbanPage.boardDenied")
          : error?.response?.data?.message || error?.message || t("kanbanPage.boardFailed");

    return (
      <div className={`flex flex-col h-full overflow-hidden ${isRtl ? "text-right" : "text-left"}`} dir={dir}>
        <ViewTabs activeTab={activeTab} onTabChange={setActiveTab} />
        <Toolbar />
        <div className="flex flex-1 items-center justify-center px-4 py-6 sm:p-8">
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-8">
            <div className="w-12 h-12 mx-auto rounded-full bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/50 flex items-center justify-center">
              <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">
              {status === 404 ? t("kanbanPage.boardNotFound") : t("kanbanPage.boardLoadTitle")}
            </h3>
            <p className="break-words text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {message}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="min-h-10 rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white transition-opacity hover:opacity-90 dark:bg-slate-100 dark:text-slate-900 cursor-pointer"
            >
              {t("kanbanPage.tryAgain")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex h-full min-h-0 flex-col overflow-hidden ${isRtl ? "text-right" : "text-left"}`} dir={dir}>
      <ViewTabs activeTab={activeTab} onTabChange={setActiveTab} />
      <Toolbar />
      {readOnly ? <ReadOnlyBanner className="mx-4 mt-3 shrink-0 sm:mx-5" /> : null}
      <Board id={boardId} columns={columns} readOnly={readOnly} />
    </div>
    
  );
  
}

export default KanbanBoard

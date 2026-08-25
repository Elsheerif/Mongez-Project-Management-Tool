import { useEffect, useMemo } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import ViewTabs from "../home/viewtabs/ViewTabs";
import Toolbar from "../home/toolbar/Toolbar";
import TaskBoardSkeleton from "../../components/loading/TaskBoardSkeleton";
import { useBoard } from "../../hooks/api/useBoards";
import { useTasks } from "../../hooks/api/useTasks";
import { useAppContext } from "../AppContext";
import useLocaleDirection from "../../hooks/useLocaleDirection";
import ReadOnlyBanner from "../../components/workspace/ReadOnlyBanner";
import { isTaskReadOnly } from "../../lib/workspaceAccess";
import { formatTranslatedStatusLabel } from "./taskStatusUtils";

export default function ListView() {
  const { boardId } = useParams();
  const { activeBoard, activeSpace, setActiveBoard, flags } = useAppContext();
  const readOnly = isTaskReadOnly(flags);
  const { setPath } = useOutletContext() || {};
  const { t, i18n } = useTranslation();
  const { dir, isRtl } = useLocaleDirection();
  const locale = i18n.language?.startsWith("ar") ? "ar-EG" : "en-US";
  const boardIdValue = boardId || activeBoard?.id;

  useEffect(() => {
    if (boardId) {
      setActiveBoard?.(boardId);
    }
  }, [boardId, setActiveBoard]);

  const { data: boardData, isLoading: boardLoading, isError: boardError, error, refetch } = useBoard(boardIdValue);
  const { data: tasks = [], isLoading: tasksLoading, isError: tasksError } = useTasks(boardIdValue);
  const columns = useMemo(() => boardData?.columns || [], [boardData?.columns]);

  useEffect(() => {
    setPath?.([
      { name: activeSpace?.name || t("common.workspace"), color: "text-slate-400", ref: "" },
      { name: boardData?.department?.name || t("kanbanPage.breadcrumb"), color: "text-red-500", ref: "" },
      { name: boardData?.name || t("legacyListView.allTasks"), color: "text-slate-800", ref: "" },
    ]);
  }, [activeSpace?.name, boardData?.department?.name, boardData?.name, setPath, t]);

  const groupedTasks = useMemo(() => {
    return columns.map((column) => ({
      column,
      tasks: (tasks || []).filter((task) => task.columnId === column.id),
    }));
  }, [columns, tasks]);

  const totalTasks = tasks?.length || 0;
  const loading = boardLoading || tasksLoading;

  if (loading) {
    return (
      <div className={`flex h-full flex-col overflow-hidden ${isRtl ? "text-right" : "text-left"}`} dir={dir}>
        <ViewTabs />
        <Toolbar />
        <TaskBoardSkeleton />
      </div>
    );
  }

  if (boardError || tasksError) {
    const status = error?.response?.status;
    const message =
      status === 404
        ? t("kanbanPage.boardMissing")
        : status === 403
          ? t("kanbanPage.boardDenied")
          : error?.response?.data?.message || error?.message || t("kanbanPage.boardFailed");

    return (
      <div className={`flex h-full flex-col overflow-hidden ${isRtl ? "text-right" : "text-left"}`} dir={dir}>
        <ViewTabs />
        <Toolbar />
        <div className="flex flex-1 items-center justify-center px-4 py-6 sm:p-8">
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-8">
            <p className="text-sm text-slate-500 dark:text-slate-400">{message}</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="min-h-10 rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white dark:bg-slate-100 dark:text-slate-900"
            >
              {t("kanbanPage.tryAgain")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex h-full flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 ${isRtl ? "text-right" : "text-left"}`} dir={dir}>
      <ViewTabs />
      <Toolbar />
      {readOnly ? <ReadOnlyBanner className="mx-4 mt-3 shrink-0" /> : null}

      <div className="global-scrollbar flex-1 overflow-y-auto px-4 py-4 sm:px-5">
        <div className="mx-auto max-w-4xl">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">{t("legacyListView.allTasks")}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t("legacyListView.task", { count: totalTasks })}
              </p>
            </div>
          </div>

          {totalTasks === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center dark:border-slate-700 dark:bg-slate-900 sm:px-6 sm:py-12">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{t("legacyListView.noTasks")}</p>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedTasks.map(({ column, tasks: columnTasks }) => (
                <section key={column.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                    <div className="min-w-0 flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: column.color || "#0ea5e9" }}
                        aria-hidden="true"
                      />
                      <h3 className="min-w-0 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{column.name}</h3>
                    </div>
                    <span className="text-xs font-medium text-slate-400">
                      {t("legacyListView.task", { count: columnTasks.length })}
                    </span>
                  </header>

                  {columnTasks.length === 0 ? (
                    <p className="px-4 py-6 text-sm text-slate-400">{t("legacyListView.noTasks")}</p>
                  ) : (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                      {columnTasks.map((task) => {
                        const assigneeName = task.assignee?.name || t("legacyListView.unassigned");
                        const dueLabel = task.dueDate
                          ? new Date(task.dueDate).toLocaleDateString(locale)
                          : null;

                        return (
                          <li key={task.id}>
                            <Link
                              to={`/tasks/${task.id}`}
                              className="flex min-w-0 items-center gap-3 px-3 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:px-4"
                            >
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-300">
                                <i className="fa-solid fa-clipboard-list text-sm" aria-hidden="true" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="break-words text-sm font-semibold text-slate-800 dark:text-slate-100 sm:truncate">
                                  {task.title || t("legacyListView.untitled")}
                                </p>
                                <p className="mt-0.5 break-words text-xs text-slate-500 dark:text-slate-400 sm:truncate">
                                  {assigneeName}
                                  {dueLabel ? ` · ${dueLabel}` : ""}
                                </p>
                              </div>
                              {task.priority ? (
                                <span className="hidden rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold uppercase text-slate-500 sm:inline dark:bg-slate-800 dark:text-slate-300">
                                  {task.priority}
                                </span>
                              ) : null}
                              {task.status ? (
                                <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  {formatTranslatedStatusLabel(t, "tableView.statuses", task.status)}
                                </span>
                              ) : null}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

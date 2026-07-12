import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import ViewTabs from '../home/viewtabs/ViewTabs';
import Toolbar from '../home/toolbar/Toolbar';
import { useBoardTableQuery, useCreateBoardTaskMutation } from '../../hooks/useDashboardQueries';
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import ReadOnlyBanner from '../../components/workspace/ReadOnlyBanner';
import { useAppContext } from '../AppContext';
import { isTaskReadOnly } from '../../lib/workspaceAccess';
import {
  formatTranslatedStatusLabel,
  getTableStatusClasses,
  normalizeTaskStatus,
} from "./taskStatusUtils";

function renderSortIcon(sortConfig, column, isRTL) {
  if (sortConfig.key !== column) {
    return <i className={`fa-solid fa-sort ${isRTL ? "mr-1" : "ml-1"} text-slate-300 dark:text-slate-600`} aria-hidden="true" />;
  }

  return (
    <i
      className={`${isRTL ? "mr-1" : "ml-1"} text-sky-600 ${
        sortConfig.direction === 'asc' ? 'fa-solid fa-arrow-up-wide-short' : 'fa-solid fa-arrow-down-wide-short'
      }`}
      aria-hidden="true"
    />
  );
}

export default function TableView() {
  const { boardId } = useParams();
  const { activeBoard, setPath } = useOutletContext() || {};
  const { flags } = useAppContext();
  const readOnly = isTaskReadOnly(flags);
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [statusFilter, setStatusFilter] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'title', direction: 'asc' });
  const [currentPage, setCurrentPage] = useState(1);
  const [createError, setCreateError] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');
  const itemsPerPage = 10;
  const locale = i18n.language?.startsWith('ar') ? 'ar-EG' : 'en-US';
  const boardIdValue = boardId || activeBoard?.id;
  const filters = useMemo(
    () => ({
      page: currentPage,
      limit: itemsPerPage,
      ...(deferredSearch.trim() ? { search: deferredSearch.trim() } : {}),
      ...(statusFilter ? { status: [statusFilter] } : {}),
    }),
    [currentPage, deferredSearch, statusFilter],
  );
  const tableQuery = useBoardTableQuery(boardIdValue, filters);
  const createTaskMutation = useCreateBoardTaskMutation();
  const board = tableQuery.data?.board || null;
  const tasks = tableQuery.data?.items || [];
  const totalItems = tableQuery.data?.total || 0;
  const loading = tableQuery.isLoading || tableQuery.isFetching;
  const error = tableQuery.error?.message || null;
  const creating = createTaskMutation.isPending;
  const formatStatusLabel = (status) => {
    return formatTranslatedStatusLabel(t, "tableView.statuses", status);
  };

  useEffect(() => {
    setPath?.([
      { name: t('common.workspace'), color: 'text-slate-400', ref: '/dashboard' },
      { name: board?.name || activeBoard?.name || t('tableView.title'), color: 'text-slate-800', ref: '' },
    ]);
  }, [setPath, board?.name, activeBoard?.name, t]);

  const sortedTasks = [...tasks].sort((a, b) => {
    const aValue = a[sortConfig.key] || '';
    const bValue = b[sortConfig.key] || '';

    if (typeof aValue === 'string') {
      return sortConfig.direction === 'asc'
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue);
    }

    return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
  });

  const totalPages = Math.max(1, Math.ceil((totalItems || tasks.length) / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedTasks = sortedTasks;

  const handleSort = (key) => {
    setSortConfig({
      key,
      direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc',
    });
  };

  const createTask = async () => {
    if (!boardIdValue || !newTaskTitle.trim()) {
      setCreateError(t('tableView.createError'));
      return;
    }

    try {
      setCreateError('');
      setCreateSuccess('');
      const boardContext = board;
      if (!boardContext) {
        throw new Error(t('tableView.boardLoading'));
      }

      await createTaskMutation.mutateAsync({
        board: boardContext,
        taskData: { title: newTaskTitle.trim() },
      });
      await tableQuery.refetch();
      setCurrentPage(1);
      setNewTaskTitle('');
      setCreateSuccess(t('tableView.createSuccess'));
    } catch (createError) {
      setCreateError(createError.message || t('tableView.createFailed'));
    }
  };

  const getStatusBadge = (status) => {
    const statusUpper = normalizeTaskStatus(status);
    const config = getTableStatusClasses(statusUpper);

    return (
      <span className={`rounded-md px-2 py-1 text-xs font-semibold ${config.bg} ${config.text}`}>
        {formatStatusLabel(statusUpper)}
      </span>
    );
  };

  const getProgressColor = (progress) => {
    if (progress >= 75) return 'bg-green-500';
    if (progress >= 50) return 'bg-blue-500';
    if (progress >= 25) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-slate-50 dark:bg-slate-900" dir={isRTL ? "rtl" : "ltr"}>
      <ViewTabs />
      <Toolbar />
      {readOnly ? <ReadOnlyBanner className="mx-4 mt-3 shrink-0" /> : null}

      <div className="shrink-0 border-b border-slate-200 bg-white px-3 py-3 dark:border-slate-700 dark:bg-slate-800 sm:px-4">
        <div className={`flex flex-col gap-3 md:flex-row md:items-center md:justify-between ${isRTL ? "md:flex-row-reverse" : ""}`}>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">{t('tableView.title')}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('tableView.connected', { board: board?.name || activeBoard?.name || t('tableView.title') })}
            </p>
          </div>
          <div className={`grid w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:w-auto lg:flex-wrap lg:items-center ${isRTL ? "lg:flex-row-reverse" : ""}`}>
            <button
              type="button"
              onClick={() => {
                setCreateError('');
                setCreateSuccess('');
                void tableQuery.refetch();
              }}
              disabled={loading || !boardIdValue}
              className="min-h-10 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-sky-300 hover:text-sky-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-sky-500/40 dark:hover:text-sky-300"
            >
              {loading ? t('tableView.refreshing') : t('tableView.refresh')}
            </button>
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder={t('tableView.searchPlaceholder')}
              className="min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-500 lg:w-48"
            />
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setCurrentPage(1);
              }}
              className="min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 lg:w-auto"
            >
              <option value="">{t('tableView.allStatuses')}</option>
              <option value="TODO">{formatStatusLabel("TODO")}</option>
              <option value="IN_PROGRESS">{formatStatusLabel("IN_PROGRESS")}</option>
              <option value="WAITING">{formatStatusLabel("WAITING")}</option>
              <option value="DONE">{formatStatusLabel("DONE")}</option>
            </select>
            <input
              value={newTaskTitle}
              onChange={(event) => setNewTaskTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  void createTask();
                }
              }}
              placeholder={t('tableView.newTaskPlaceholder')}
              className="min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-500 lg:w-56"
            />
            <button
              type="button"
              onClick={() => void createTask()}
              disabled={creating || !newTaskTitle.trim() || !boardIdValue}
              className="min-h-10 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creating ? t('tableView.creating') : t('tableView.createTask')}
            </button>
          </div>
        </div>
        {createError ? <p className="mt-3 text-xs font-medium text-rose-600">{createError}</p> : null}
        {createSuccess ? <p className="mt-3 text-xs font-medium text-emerald-600">{createSuccess}</p> : null}
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-slate-500 dark:text-slate-400">{t('tableView.loading')}</p>
          </div>
        ) : error ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-red-500 dark:text-red-300">{t('tableView.errorPrefix', { message: error })}</p>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-auto">
              <table className="w-full min-w-[760px] border-collapse bg-white dark:bg-slate-800">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/90">
                  <tr>
                    <th
                      className={`cursor-pointer whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700/70 ${isRTL ? "border-l border-slate-200 text-right dark:border-slate-700" : "border-r border-slate-200 text-left dark:border-slate-700"}`}
                      onClick={() => handleSort('title')}
                    >
                      {t('tableView.headers.task')} {renderSortIcon(sortConfig, 'title', isRTL)}
                    </th>
                    <th
                      className={`cursor-pointer whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700/70 ${isRTL ? "border-l border-slate-200 text-right dark:border-slate-700" : "border-r border-slate-200 text-left dark:border-slate-700"}`}
                      onClick={() => handleSort('status')}
                    >
                      {t('tableView.headers.status')} {renderSortIcon(sortConfig, 'status', isRTL)}
                    </th>
                    <th className={`w-24 px-4 py-3 text-center text-xs font-semibold text-slate-600 dark:text-slate-300 ${isRTL ? "border-l border-slate-200 dark:border-slate-700" : "border-r border-slate-200 dark:border-slate-700"}`}>
                      {t('tableView.headers.progress')}
                    </th>
                    <th
                      className={`cursor-pointer whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700/70 ${isRTL ? "border-l border-slate-200 text-right dark:border-slate-700" : "border-r border-slate-200 text-left dark:border-slate-700"}`}
                      onClick={() => handleSort('dueDate')}
                    >
                      {t('tableView.headers.dueDate')} {renderSortIcon(sortConfig, 'dueDate', isRTL)}
                    </th>
                    <th className={`w-12 px-4 py-3 text-center text-xs font-semibold text-slate-600 dark:text-slate-300 ${isRTL ? "border-l border-slate-200 dark:border-slate-700" : "border-r border-slate-200 dark:border-slate-700"}`}>
                      {t('tableView.headers.assignee')}
                    </th>
                    <th className={`px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300 ${isRTL ? "text-right" : "text-left"}`}>
                      {t('tableView.headers.description')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {paginatedTasks.map((task) => (
                    <tr
                      key={task.id}
                      className="cursor-pointer transition-colors hover:bg-blue-50 dark:hover:bg-sky-950/20"
                      onClick={() => navigate(`/tasks/${task.id}`)}
                    >
                      <td className={`max-w-xs truncate px-4 py-3 text-sm font-medium text-slate-900 dark:text-slate-100 ${isRTL ? "border-l border-slate-200 text-right dark:border-slate-700" : "border-r border-slate-200 text-left dark:border-slate-700"}`}>
                        {task.title || task.name || t('tableView.defaults.untitled')}
                      </td>
                      <td className={`px-4 py-3 text-sm ${isRTL ? "border-l border-slate-200 text-right dark:border-slate-700" : "border-r border-slate-200 text-left dark:border-slate-700"}`}>
                        {getStatusBadge(task.status || task.statusId)}
                      </td>
                      <td className={`px-4 py-3 ${isRTL ? "border-l border-slate-200 dark:border-slate-700" : "border-r border-slate-200 dark:border-slate-700"}`}>
                        <div className={`flex items-center gap-2 ${isRTL ? "flex-row-reverse" : ""}`}>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                            <div
                              className={`h-full rounded-full transition-all ${getProgressColor(task.progress || 0)}`}
                              style={{ width: `${task.progress || 0}%` }}
                            />
                          </div>
                          <span className="w-8 whitespace-nowrap text-xs font-semibold text-slate-600 dark:text-slate-300">
                            {task.progress || 0}%
                          </span>
                        </div>
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 text-sm text-slate-600 dark:text-slate-300 ${isRTL ? "border-l border-slate-200 text-right dark:border-slate-700" : "border-r border-slate-200 text-left dark:border-slate-700"}`}>
                        {task.dueDate
                          ? new Date(task.dueDate).toLocaleDateString(locale, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })
                          : t('tableView.defaults.notSet')}
                      </td>
                      <td className={`px-4 py-3 ${isRTL ? "border-l border-slate-200 dark:border-slate-700" : "border-r border-slate-200 dark:border-slate-700"}`}>
                        {task.assignee && (
                          <div
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-blue-500 text-xs font-bold text-white"
                            title={typeof task.assignee === 'string' ? task.assignee : task.assignee?.name}
                          >
                            {(typeof task.assignee === 'string' ? task.assignee : task.assignee?.name || '')
                              .substring(0, 2)
                              .toUpperCase() || 'A'}
                          </div>
                        )}
                      </td>
                      <td className={`truncate px-4 py-3 text-sm text-slate-600 dark:text-slate-300 ${isRTL ? "text-right" : "text-left"}`}>
                        {task.description || task.comment || t('tableView.defaults.noDescription')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {tasks.length === 0 && !loading && (
                <div className="flex h-full items-center justify-center">
                  <p className="text-slate-400 dark:text-slate-500">
                    {search || statusFilter ? t('tableView.defaults.noTasksFiltered') : t('tableView.defaults.noTasks')}
                  </p>
                </div>
              )}
            </div>

            {totalPages > 1 && (
              <div className={`flex flex-col gap-3 border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800 sm:flex-row sm:items-center sm:justify-between ${isRTL ? "sm:flex-row-reverse" : ""}`}>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {t('tableView.pagination.showing', {
                    from: (safeCurrentPage - 1) * itemsPerPage + 1,
                    to: Math.min((safeCurrentPage - 1) * itemsPerPage + paginatedTasks.length, totalItems || paginatedTasks.length),
                    total: totalItems || paginatedTasks.length,
                  })}
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, safeCurrentPage - 1))}
                    disabled={safeCurrentPage === 1}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {t('tableView.pagination.previous')}
                  </button>
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`rounded border px-2 py-1 text-xs transition-all ${
                        safeCurrentPage === page
                          ? 'border-sky-500 bg-sky-500 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => setCurrentPage(Math.min(totalPages, safeCurrentPage + 1))}
                    disabled={safeCurrentPage === totalPages}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {t('tableView.pagination.next')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

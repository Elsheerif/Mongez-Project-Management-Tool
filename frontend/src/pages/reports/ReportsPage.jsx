import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import ReportsToolbar from "./ReportsToolbar";
import AIInsightsPanel from "./AIInsightsPanel";
import TaskVolumeChart from "./TaskVolumeChart";
import TopPerformersList from "./TopPerformersList";
import PriorityBreakdown from "./PriorityBreakdown";
import CumulativeFlowChart from "./CumulativeFlowChart";
import StatsSection from "./StatsSection";
import useLocaleDirection from "../../hooks/useLocaleDirection";
import { useSpaceDepartments } from "../../hooks/api/useSpaces";
import { resolveScopeLabel } from "./reportsFilterUtils";

const ReportsPage = ({ setPath }) => {
  const { t } = useTranslation();
  const { dir, isRtl } = useLocaleDirection();
  const [filters, setFilters] = useState({
    spaceId: "",
    spaceName: "",
    departmentId: null,
    boardId: null,
    memberId: "",
    period: "month",
    customRange: { from: "", to: "" },
  });

  const { data: departmentsResponse = [] } = useSpaceDepartments(filters.spaceId);

  const departments = useMemo(() => {
    const rawList = Array.isArray(departmentsResponse)
      ? departmentsResponse
      : departmentsResponse?.departments || [];

    return rawList.map((department) => ({
      ...department,
      boards: department.boards || [],
    }));
  }, [departmentsResponse]);

  const handleFiltersChange = useCallback((updater) => {
    setFilters((current) => (typeof updater === "function" ? updater(current) : { ...current, ...updater }));
  }, []);

  const scopeLabel = useMemo(
    () =>
      resolveScopeLabel(
        filters.boardId
          ? `board:${filters.boardId}`
          : filters.departmentId
            ? `dept:${filters.departmentId}`
            : "space",
        { id: filters.spaceId, name: filters.spaceName },
        departments,
        t,
      ),
    [filters.boardId, filters.departmentId, filters.spaceId, filters.spaceName, departments, t],
  );

  useEffect(() => {
    setPath([
      {
        name: scopeLabel || t("common.workspace"),
        color: "text-slate-400",
        ref: "",
      },
      {
        name: t("reportsPage.breadcrumb"),
        color: "text-slate-800",
        ref: "",
      },
    ]);
  }, [scopeLabel, setPath, t]);

  return (
    <div
      className={`flex h-full min-h-0 overflow-hidden bg-slate-50 font-sans dark:bg-slate-900 ${isRtl ? "text-right" : "text-left"}`}
      dir={dir}
    >
      <div className="flex flex-1 flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto" aria-label={t("reportsPage.aria")}>
          <div className="mx-auto max-w-[1400px] px-4 py-5 sm:px-6 sm:py-6">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
              <div className="min-w-0">
                <h1 className="mb-1.5 text-[22px] font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
                  {t("reportsPage.title")}
                </h1>
                <p className="max-w-xl break-words text-[14px] text-slate-500 dark:text-slate-400">
                  {t("reportsPage.description", {
                    workspace: scopeLabel || t("common.workspace"),
                  })}
                </p>
              </div>
            </div>

            <ReportsToolbar filters={filters} onFiltersChange={handleFiltersChange} />

            <AIInsightsPanel filters={filters} />
            <StatsSection filters={filters} />

            <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <TaskVolumeChart filters={filters} />
              </div>
              <TopPerformersList filters={filters} />
            </div>

            <div className="grid grid-cols-1 gap-6 pb-6 lg:grid-cols-2">
              <PriorityBreakdown filters={filters} />
              <CumulativeFlowChart filters={filters} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ReportsPage;

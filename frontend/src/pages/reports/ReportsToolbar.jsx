import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "../../components/ui/Button";
import FilterDropdown from "../../components/reports/FilterDropdown";
import { useSpaces, useSpaceDepartments } from "../../hooks/api/useSpaces";
import { useReportMembers } from "../../hooks/api/useAnalytics";
import useLocaleDirection from "../../hooks/useLocaleDirection";
import { readActiveSpaceId } from "../../utils/appStorageKeys";
import {
  useScopedDepartmentFilters,
  withLockedDepartmentScope,
} from "../../hooks/useScopedDepartmentFilters";
import {
  buildScopeValue,
  flattenReportScopeOptions,
  parseScopeValue,
} from "./reportsFilterUtils";

const ReportsToolbar = ({
  filters,
  onFiltersChange,
}) => {
  const { t } = useTranslation();
  const { dir } = useLocaleDirection();
  const [showCustomRange, setShowCustomRange] = useState(filters.period === "custom");

  const dateFilters = useMemo(
    () => [
      { key: "month", label: t("reportsPage.periods.last30Days") },
      { key: "quarter", label: t("reportsPage.periods.thisQuarter") },
      { key: "year", label: t("reportsPage.periods.thisYear") },
      { key: "custom", label: t("reportsPage.periods.customDate") },
    ],
    [t],
  );

  const { data: spacesResponse, isLoading: spacesLoading, error: spacesError } = useSpaces();
  const rawSpacesList = Array.isArray(spacesResponse)
    ? spacesResponse
    : spacesResponse?.spaces || [];

  const normalizedSpaces = rawSpacesList.map((space) => ({
    ...space,
    id: space.id,
    name: space.name,
  }));

  const selectedSpace =
    normalizedSpaces.find((space) => space.id === filters.spaceId) || normalizedSpaces[0] || null;

  const { isScopeLocked, lockedDepartmentId } = useScopedDepartmentFilters(selectedSpace?.id);

  const { data: departmentsResponse = [], isLoading: departmentsLoading } = useSpaceDepartments(
    selectedSpace?.id,
  );

  const departments = useMemo(() => {
    const rawList = Array.isArray(departmentsResponse)
      ? departmentsResponse
      : departmentsResponse?.departments || [];

    return rawList.map((department) => ({
      ...department,
      boards: department.boards || [],
    }));
  }, [departmentsResponse]);

  const { data: members = [] } = useReportMembers(selectedSpace?.id);

  const scopeMenu = useMemo(
    () => flattenReportScopeOptions(selectedSpace, departments, t),
    [selectedSpace, departments, t],
  );

  const scopeValue = buildScopeValue({
    departmentId: filters.departmentId,
    boardId: filters.boardId,
  });

  const spaceOptions = useMemo(
    () =>
      normalizedSpaces.map((space) => ({
        value: space.id,
        label: space.name,
        kind: "space",
      })),
    [normalizedSpaces],
  );

  const memberOptions = useMemo(
    () =>
      members.map((member) => ({
        value: member.id,
        label: member.name,
        kind: "member",
      })),
    [members],
  );

  useEffect(() => {
    if (filters.spaceId || normalizedSpaces.length === 0) {
      return;
    }

    const preferredSpaceId = readActiveSpaceId();
    const initialSpace =
      normalizedSpaces.find((space) => space.id === preferredSpaceId) || normalizedSpaces[0];

    if (initialSpace) {
      onFiltersChange({
        spaceId: initialSpace.id,
        spaceName: initialSpace.name,
        departmentId: null,
        boardId: null,
        memberId: "",
      });
    }
  }, [filters.spaceId, normalizedSpaces, onFiltersChange]);

  useEffect(() => {
    if (!isScopeLocked || !lockedDepartmentId) {
      return;
    }

    if (filters.departmentId === lockedDepartmentId && !filters.boardId) {
      return;
    }

    onFiltersChange((current) =>
      withLockedDepartmentScope(current, lockedDepartmentId, isScopeLocked),
    );
  }, [filters.boardId, filters.departmentId, isScopeLocked, lockedDepartmentId, onFiltersChange]);

  const lockedDepartmentName = useMemo(() => {
    if (!lockedDepartmentId) {
      return "";
    }

    return departments.find((department) => department.id === lockedDepartmentId)?.name || "";
  }, [departments, lockedDepartmentId]);

  const updateFilters = (patch) => {
    onFiltersChange((current) => ({ ...current, ...patch }));
  };

  const handleSpaceChange = (spaceId) => {
    const space = normalizedSpaces.find((item) => item.id === spaceId);
    updateFilters({
      spaceId: space?.id || "",
      spaceName: space?.name || "",
      departmentId: null,
      boardId: null,
      memberId: "",
    });
  };

  const handleScopeChange = (nextScopeValue) => {
    if (isScopeLocked) {
      return;
    }

    const parsed = parseScopeValue(nextScopeValue);

    if (parsed.boardId) {
      const parentDepartment = departments.find((department) =>
        (department.boards || []).some((board) => board.id === parsed.boardId),
      );
      updateFilters({
        departmentId: parentDepartment?.id || null,
        boardId: parsed.boardId,
      });
      return;
    }

    updateFilters(parsed);
  };

  const handlePeriodChange = (period) => {
    setShowCustomRange(period === "custom");
    updateFilters({ period });
  };

  return (
    <div
      className="mb-6 rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-slate-700 dark:bg-slate-800 sm:px-6"
      dir={dir}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0"
            role="group"
            aria-label={t("reportsPage.dateRangeAria")}
          >
            {dateFilters.map(({ key, label }) => (
              <Button
                key={key}
                variant="outline"
                size="md"
                active={filters.period === key}
                onClick={() => handlePeriodChange(key)}
                aria-pressed={filters.period === key}
                className="min-h-10 shrink-0 whitespace-nowrap"
              >
                {label}
              </Button>
            ))}
          </div>

          <div
            className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start"
            role="group"
            aria-label={t("reportsPage.scopeAria")}
          >
            <FilterDropdown
              id="reports-space-select"
              label={t("reportsPage.spaceFilterLabel")}
              value={selectedSpace?.id || ""}
              onChange={handleSpaceChange}
              options={spaceOptions}
              disabled={spacesLoading || Boolean(spacesError)}
              loading={spacesLoading}
              placeholder={
                spacesError ? t("reportsPage.failedSpaces") : t("reportsPage.loadingSpaces")
              }
            />

            <div className="flex min-w-0 flex-col gap-1 sm:min-w-[200px]">
              <FilterDropdown
                id="reports-scope-select"
                label={t("reportsPage.hierarchyFilterLabel")}
                value={scopeValue}
                onChange={handleScopeChange}
                groups={scopeMenu.groups}
                disabled={!selectedSpace?.id || departmentsLoading || isScopeLocked}
                loading={departmentsLoading}
                placeholder={t("reportsPage.hierarchyFilterLabel")}
                searchable
                menuWidth={380}
                searchPlaceholder={t("reportsPage.searchScope")}
                emptyLabel={t("reportsPage.scopeEmpty")}
              />
              {isScopeLocked ? (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t("reportsPage.scopeLockedHint", {
                    department: lockedDepartmentName || t("permissions.departmentScope.fallback"),
                  })}
                </p>
              ) : null}
            </div>

            <FilterDropdown
              id="reports-member-select"
              label={t("reportsPage.memberFilterLabel")}
              value={filters.memberId || ""}
              onChange={(memberId) => updateFilters({ memberId })}
              options={[{ value: "", label: t("reportsPage.allMembers"), kind: "member" }, ...memberOptions]}
              disabled={!selectedSpace?.id}
              placeholder={t("reportsPage.allMembers")}
              searchable={memberOptions.length > 8}
              searchPlaceholder={t("reportsPage.searchMembers")}
            />
          </div>
        </div>

        {showCustomRange ? (
          <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 dark:border-slate-700 dark:bg-slate-900/50 sm:flex-row sm:items-end sm:px-4">
            <label className="flex min-w-0 flex-col gap-1 text-[12px] font-semibold text-slate-600 dark:text-slate-300">
              {t("reportsPage.customFrom")}
              <input
                type="date"
                value={filters.customRange?.from || ""}
                onChange={(event) =>
                  updateFilters({
                    customRange: {
                      ...filters.customRange,
                      from: event.target.value,
                    },
                  })
                }
                className="min-h-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] font-medium text-slate-700 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200"
              />
            </label>
            <label className="flex min-w-0 flex-col gap-1 text-[12px] font-semibold text-slate-600 dark:text-slate-300">
              {t("reportsPage.customTo")}
              <input
                type="date"
                value={filters.customRange?.to || ""}
                onChange={(event) =>
                  updateFilters({
                    customRange: {
                      ...filters.customRange,
                      to: event.target.value,
                    },
                  })
                }
                className="min-h-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] font-medium text-slate-700 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200"
              />
            </label>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:pb-2">
              {t("reportsPage.customRangeHint")}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default ReportsToolbar;

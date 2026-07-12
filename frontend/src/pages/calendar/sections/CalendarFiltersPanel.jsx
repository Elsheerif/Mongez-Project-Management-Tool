import { useMemo } from "react";
import FilterDropdown from "../../../components/reports/FilterDropdown";
import { useSpaces, useSpaceDepartments } from "../../../hooks/api/useSpaces";
import { useScopedDepartmentFilters } from "../../../hooks/useScopedDepartmentFilters";
import {
  buildScopeValue,
  flattenReportScopeOptions,
  parseScopeValue,
} from "../../reports/reportsFilterUtils";

export default function CalendarFiltersPanel({
  draftFilters,
  invalidEventCount,
  isRTL,
  onApplyFilters,
  onClearFilters,
  onScopeFiltersChange,
  onUpdateDraftFilters,
  onUseActiveWorkspace,
  preferences,
  t,
  children,
}) {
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
    normalizedSpaces.find((space) => space.id === draftFilters.spaceId) || normalizedSpaces[0] || null;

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

  const scopeMenu = useMemo(
    () => flattenReportScopeOptions(selectedSpace, departments, t),
    [selectedSpace, departments, t],
  );

  const scopeValue = buildScopeValue({
    departmentId: draftFilters.departmentId || null,
    boardId: draftFilters.boardId || null,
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

  const lockedDepartmentName = useMemo(() => {
    if (!lockedDepartmentId) {
      return "";
    }

    return departments.find((department) => department.id === lockedDepartmentId)?.name || "";
  }, [departments, lockedDepartmentId]);

  const handleSpaceChange = (spaceId) => {
    const space = normalizedSpaces.find((item) => item.id === spaceId);
    onScopeFiltersChange({
      spaceId: space?.id || "",
      departmentId: "",
      boardId: "",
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
      onScopeFiltersChange({
        departmentId: parentDepartment?.id || "",
        boardId: parsed.boardId,
      });
      return;
    }

    onScopeFiltersChange({
      departmentId: parsed.departmentId || "",
      boardId: parsed.boardId || "",
    });
  };

  return (
    <div className="rounded-[24px] border border-slate-200 bg-white p-3 shadow-[0_18px_40px_rgba(15,23,42,0.05)] dark:border-slate-700 dark:bg-slate-800 sm:rounded-[28px] sm:p-5">
      <div className="mb-4 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div
          className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start"
          role="group"
          aria-label={t("reportsPage.scopeAria")}
        >
          <FilterDropdown
            id="calendar-space-select"
            label={t("reportsPage.spaceFilterLabel")}
            value={selectedSpace?.id || draftFilters.spaceId || ""}
            onChange={handleSpaceChange}
            options={spaceOptions}
            disabled={spacesLoading || Boolean(spacesError)}
            loading={spacesLoading}
            placeholder={
              spacesError ? t("reportsPage.failedSpaces") : t("reportsPage.loadingSpaces")
            }
          />

          <div className="flex w-full min-w-0 flex-col gap-1 sm:min-w-[200px]">
            <FilterDropdown
              id="calendar-scope-select"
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
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="w-full min-w-0 sm:min-w-[140px]">
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
              {t("calendar.filters.holidayCountry")}
            </label>
            <input
              value={draftFilters.holidayCountry}
              onChange={(event) =>
                onUpdateDraftFilters((current) => ({
                  ...current,
                  holidayCountry: event.target.value.toUpperCase(),
                }))
              }
              placeholder={preferences?.holidayCountry || ""}
              className={`w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[13px] uppercase text-slate-700 outline-none transition focus:border-sky-300 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:focus:border-sky-500/40 dark:focus:bg-slate-800 ${isRTL ? "text-right" : "text-left"}`}
            />
          </div>

          <div className={`grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:items-center ${isRTL ? "sm:flex-row-reverse" : ""}`}>
            <button
              type="button"
              onClick={onApplyFilters}
              className="min-h-10 rounded-2xl bg-sky-500 px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-sky-600"
            >
              {t("calendar.filters.apply")}
            </button>
            <button
              type="button"
              onClick={onUseActiveWorkspace}
              className="min-h-10 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-[12px] font-semibold text-slate-600 transition hover:border-sky-300 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-500/40 dark:hover:text-sky-300"
            >
              {t("calendar.filters.useActive")}
            </button>
            <button
              type="button"
              onClick={onClearFilters}
              className="min-h-10 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-[12px] font-semibold text-slate-600 transition hover:border-sky-300 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-500/40 dark:hover:text-sky-300"
            >
              {t("calendar.filters.reset")}
            </button>
          </div>
        </div>
      </div>

      <div className="mb-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[12px] text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
        {t("calendar.notices.nonWorking")}
      </div>

      {invalidEventCount > 0 ? (
        <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          {invalidEventCount === 1
            ? t("calendar.notices.invalidEntries", { count: invalidEventCount })
            : t("calendar.notices.invalidEntriesPlural", { count: invalidEventCount })}
        </div>
      ) : null}

      {children}
    </div>
  );
}

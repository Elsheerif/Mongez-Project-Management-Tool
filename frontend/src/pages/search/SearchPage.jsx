import { useState, useMemo, useCallback, useEffect } from "react";
import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import NoResults from "./NoResults";
import ResultFilterTabs from "./sections/ResultFilterTabs";
import SearchHero from "./sections/SearchHero";
import ResultItem from "../../components/search/ResultItem";
import { useAppContext } from "../AppContext";
import { useGlobalSearch } from "../../hooks/api/useSearch";
import { useSpaceMembersQuery } from "../../hooks/useSettingsQueries";
import { useScopedDepartmentFilters } from "../../hooks/useScopedDepartmentFilters";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import { mapSearchResults } from "../../utils/searchResultUtils";

export default function SearchPage() {
  const { t } = useTranslation();
  const { locale } = useLocaleDirection();
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get("q") || "";

  const [query, setQuery] = useState(qParam);
  const [activeQuery, setActiveQuery] = useState(qParam);
  const [activeFilter, setActiveFilter] = useState("all");

  const { activeSpaceId } = useAppContext();
  const { isScopeLocked } = useScopedDepartmentFilters(activeSpaceId);
  const { data: rawSearchResults, isLoading: searchLoading } = useGlobalSearch(activeQuery, activeSpaceId);
  const { data: spaceMembers, isLoading: membersLoading } = useSpaceMembersQuery(activeSpaceId);

  useEffect(() => {
    setQuery(qParam);
    setActiveQuery(qParam);
  }, [qParam]);

  const hasResults = Boolean(activeQuery.trim());

  const mappedResults = useMemo(
    () =>
      mapSearchResults({
        rawSearchResults,
        spaceMembers,
        query: activeQuery,
        locale,
        t,
      }),
    [activeQuery, locale, rawSearchResults, spaceMembers, t],
  );

  const filteredResults = useMemo(() => {
    if (activeFilter === "all") return mappedResults;
    return mappedResults.filter((result) => result.type === activeFilter);
  }, [mappedResults, activeFilter]);

  const tabCounts = useMemo(
    () => ({
      all: mappedResults.length,
      tasks: mappedResults.filter((result) => result.type === "tasks").length,
      files: mappedResults.filter((result) => result.type === "files").length,
      people: mappedResults.filter((result) => result.type === "people").length,
      comments: mappedResults.filter((result) => result.type === "comments").length,
    }),
    [mappedResults],
  );

  const tabs = useMemo(
    () => [
      { id: "all", label: t("searchPage.tabs.all"), count: tabCounts.all },
      { id: "tasks", label: t("searchPage.tabs.tasks"), count: tabCounts.tasks },
      { id: "files", label: t("searchPage.tabs.files"), count: tabCounts.files },
      { id: "people", label: t("searchPage.tabs.people"), count: tabCounts.people },
      { id: "comments", label: t("searchPage.tabs.comments"), count: tabCounts.comments },
    ],
    [tabCounts, t],
  );

  const handleSearch = useCallback(
    (nextQuery) => {
      if (!nextQuery.trim()) return;
      setSearchParams({ q: nextQuery });
    },
    [setSearchParams],
  );

  const handleQueryChange = useCallback(
    (value) => {
      setQuery(value);
      if (!value.trim()) {
        setSearchParams({});
      }
    },
    [setSearchParams],
  );

  const isLoading = searchLoading || membersLoading;

  return (
    <main
      className="flex-1 overflow-y-auto"
      aria-label={hasResults ? t("searchPage.resultsAria", { query: activeQuery }) : t("searchPage.emptyAria")}
    >
      {!hasResults ? (
        <SearchHero query={query} onQueryChange={handleQueryChange} onSearch={handleSearch} />
      ) : (
        <div className="mx-auto max-w-[820px] px-6 py-6">
          {isScopeLocked ? (
            <p
              role="status"
              className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm text-sky-900 dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-sky-100"
            >
              {t("searchPage.departmentScopeHint")}
            </p>
          ) : null}
          <ResultFilterTabs tabs={tabs} activeId={activeFilter} onChange={setActiveFilter} />

          {isLoading ? (
            <div className="flex flex-col gap-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="flex gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 animate-pulse dark:border-slate-700 dark:bg-slate-800"
                >
                  <div className="h-10 w-10 rounded-lg bg-slate-200 dark:bg-slate-700"></div>
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-4 w-1/4 rounded bg-slate-200 dark:bg-slate-700"></div>
                    <div className="h-3 w-3/4 rounded bg-slate-200 dark:bg-slate-700"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredResults.length === 0 ? (
            <NoResults query={activeQuery} />
          ) : (
            <div className="flex flex-col gap-2" role="list" aria-label={t("searchPage.listAria", { count: filteredResults.length })}>
              {filteredResults.map((result) => (
                <ResultItem key={result.id} result={result} query={activeQuery} />
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
}

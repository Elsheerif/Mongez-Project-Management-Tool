import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { useAppContext } from "../../pages/AppContext";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import { useGlobalSearch } from "../../hooks/api/useSearch";
import { useSpaceMembersQuery } from "../../hooks/useSettingsQueries";
import { mapSearchResults } from "../../utils/searchResultUtils";

const SEARCH_DEBOUNCE_MS = 300;
const PREVIEW_LIMIT = 5;

const QUICK_SUGGESTIONS = [
  "Overdue tasks this week",
  "Who is assigned to Curriculum?",
  "Ministry permit status",
];

const GlobalSearchPopover = () => {
  const { t } = useTranslation();
  const { isRTL, locale } = useLocaleDirection();
  const navigate = useNavigate();
  const { activeSpaceId } = useAppContext();
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const { data: rawSearchResults, isLoading: searchLoading, isFetching } = useGlobalSearch(debouncedQuery, activeSpaceId);
  const { data: spaceMembers, isLoading: membersLoading } = useSpaceMembersQuery(activeSpaceId);

  useEffect(() => {
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }

    debounceRef.current = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, [query]);

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
        window.requestAnimationFrame(() => inputRef.current?.focus());
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const mappedResults = useMemo(
    () =>
      mapSearchResults({
        rawSearchResults,
        spaceMembers,
        query: debouncedQuery,
        locale,
        t,
      }),
    [debouncedQuery, locale, rawSearchResults, spaceMembers, t],
  );

  const previewResults = mappedResults.slice(0, PREVIEW_LIMIT);
  const hasQuery = Boolean(query.trim());
  const hasDebouncedQuery = Boolean(debouncedQuery);
  const isLoading = hasDebouncedQuery && (searchLoading || membersLoading || isFetching);

  const openFullSearch = useCallback(
    (value = query) => {
      const trimmed = value.trim();
      setOpen(false);
      setQuery("");
      setDebouncedQuery("");
      navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
    },
    [navigate, query],
  );

  const handleResultSelect = useCallback(
    (result) => {
      if (!result?.targetUrl) {
        return;
      }

      setOpen(false);
      setQuery("");
      setDebouncedQuery("");
      navigate(result.targetUrl);
    },
    [navigate],
  );

  return (
    <div ref={containerRef} className="global-search relative order-3 mx-0 w-full max-w-none flex-[1_0_100%] sm:order-none sm:mx-4 sm:max-w-xl sm:flex-1" id="unifiedSearch">
      <div
        className={`global-search-input relative flex items-center rounded-xl border px-3 py-1.5 transition-all duration-200 ${
          open
            ? "border-slate-300 bg-white shadow-sm dark:border-slate-600 dark:bg-slate-900"
            : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-slate-600"
        }`}
        data-tour="global-search"
        data-focused={open ? "true" : "false"}
      >
        <i
          className={`fa-solid fa-magnifying-glass text-slate-400 ${isRTL ? "ml-2" : "mr-2"} dark:text-slate-500`}
          aria-hidden="true"
        />
        <i
          className={`fa-solid fa-wand-magic-sparkles text-purple-400 opacity-50 ${isRTL ? "ml-2" : "mr-2"}`}
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder={t("layout.searchPlaceholder")}
          className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:outline-none focus:ring-0 dark:text-slate-100 dark:placeholder:text-slate-500"
          onFocus={() => setOpen(true)}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              openFullSearch(event.currentTarget.value);
            }
          }}
          aria-label={t("layout.searchAria")}
          aria-expanded={open}
          aria-controls="global-search-panel"
          role="combobox"
          autoComplete="off"
        />
        <span
          className={`hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400 md:block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500 ${isRTL ? "mr-2" : "ml-2"}`}
        >
          {t("layout.shortcut")}
        </span>
      </div>

      {open ? (
        <div
          id="global-search-panel"
          className={`global-search-panel fixed inset-x-3 top-[116px] z-40 mt-2 max-h-[calc(100dvh-136px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900 sm:absolute sm:inset-x-0 sm:top-auto sm:max-h-none ${isRTL ? "left-0 right-0" : "left-0 right-0"}`}
          role="listbox"
          aria-label={t("layout.searchPreviewTitle")}
        >
          <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t("layout.searchPreviewTitle")}
            </p>
          </div>

          {!hasQuery ? (
            <div className="px-4 py-4">
              <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">{t("layout.searchPreviewHint")}</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setQuery(suggestion);
                      setDebouncedQuery(suggestion);
                    }}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-700 dark:hover:bg-sky-950/40 dark:hover:text-sky-300"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : isLoading ? (
            <div className="space-y-2 px-4 py-4">
              {[1, 2, 3].map((item) => (
                <div key={item} className="flex animate-pulse items-center gap-3 rounded-xl px-2 py-2">
                  <div className="h-9 w-9 rounded-xl bg-slate-200 dark:bg-slate-700" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/3 rounded bg-slate-200 dark:bg-slate-700" />
                    <div className="h-2.5 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
                  </div>
                </div>
              ))}
            </div>
          ) : previewResults.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{t("layout.searchPreviewNoResults")}</p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{t("layout.searchPreviewTryFull")}</p>
            </div>
          ) : (
            <ul className="max-h-[320px] overflow-y-auto py-1 global-scrollbar">
              {previewResults.map((result) => (
                <li key={`${result.type}-${result.id}`}>
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => handleResultSelect(result)}
                    disabled={!result.targetUrl}
                    className={`global-search-result-row flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 disabled:cursor-default disabled:opacity-60 dark:hover:bg-slate-800/70 ${isRTL ? "text-right" : "text-left"}`}
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${result.iconBg}`}
                    >
                      <i className={`fa-solid ${result.icon} ${result.iconColor} text-sm`} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {result.title}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">
                        {result.description}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-slate-100 px-3 py-2 dark:border-slate-800">
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => openFullSearch()}
              className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-sky-600 transition hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/30"
            >
              {hasQuery ? t("layout.searchPreviewViewAll") : t("layout.searchPreviewOpenPage")}
              <i className={`fa-solid ${isRTL ? "fa-arrow-left" : "fa-arrow-right"} text-[10px]`} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default GlobalSearchPopover;

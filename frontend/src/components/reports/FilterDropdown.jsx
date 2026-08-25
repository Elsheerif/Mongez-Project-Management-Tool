import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import useLocaleDirection from "../../hooks/useLocaleDirection";

const triggerClassName =
  "flex min-h-10 w-full min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-100 disabled:cursor-not-allowed disabled:opacity-60 sm:min-w-[200px] sm:max-w-[280px] dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:bg-slate-800 dark:focus:ring-sky-900/40";

function OptionIcon({ kind }) {
  if (kind === "space") {
    return <i className="fa-solid fa-building text-[11px] text-indigo-500" aria-hidden="true" />;
  }
  if (kind === "department") {
    return <i className="fa-regular fa-folder text-[11px] text-amber-500" aria-hidden="true" />;
  }
  if (kind === "board") {
    return <i className="fa-solid fa-table-columns text-[11px] text-sky-500" aria-hidden="true" />;
  }
  if (kind === "member") {
    return <i className="fa-regular fa-user text-[11px] text-slate-400" aria-hidden="true" />;
  }
  return <i className="fa-solid fa-layer-group text-[11px] text-slate-400" aria-hidden="true" />;
}

function computeMenuPosition(triggerRect, menuWidth, menuHeight, isRTL) {
  const viewportPadding = 12;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  let left = isRTL ? triggerRect.right - menuWidth : triggerRect.left;
  let top = triggerRect.bottom + 8;

  if (left + menuWidth > viewportWidth - viewportPadding) {
    left = viewportWidth - menuWidth - viewportPadding;
  }
  if (left < viewportPadding) {
    left = viewportPadding;
  }

  if (top + menuHeight > viewportHeight - viewportPadding) {
    const aboveTop = triggerRect.top - menuHeight - 8;
    if (aboveTop >= viewportPadding) {
      top = aboveTop;
    }
  }

  const maxSafeWidth = viewportWidth - viewportPadding * 2;
  return { left, top, width: Math.min(maxSafeWidth, Math.max(triggerRect.width, Math.min(menuWidth, maxSafeWidth))) };
}

const FilterDropdown = ({
  id,
  label,
  value,
  onChange,
  options = [],
  groups = [],
  disabled = false,
  loading = false,
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  searchable = false,
  emptyLabel = "No options",
  triggerIcon = null,
  menuWidth = 360,
}) => {
  const { isRTL } = useLocaleDirection();
  const fallbackId = useId();
  const menuId = id || fallbackId;
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menuStyle, setMenuStyle] = useState(null);

  const flatOptions = useMemo(() => {
    if (groups.length > 0) {
      return groups.flatMap((group) =>
        group.items.map((item) => ({
          ...item,
          group: group.label,
        })),
      );
    }
    return options;
  }, [groups, options]);

  const selectedOption = flatOptions.find((option) => option.value === value);

  const filteredGroups = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return groups.length > 0 ? groups : [{ label: "", items: options }];
    }

    const filterItems = (items) =>
      items.filter((item) => {
        const haystack = `${item.label} ${item.description || ""} ${item.group || ""}`.toLowerCase();
        return haystack.includes(normalizedQuery);
      });

    if (groups.length > 0) {
      return groups
        .map((group) => ({
          ...group,
          items: filterItems(group.items),
        }))
        .filter((group) => group.items.length > 0);
    }

    return [{ label: "", items: filterItems(options) }];
  }, [groups, options, query]);

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) {
      return;
    }

    const triggerRect = trigger.getBoundingClientRect();
    const measuredHeight = menuRef.current?.offsetHeight || 320;
    const nextStyle = computeMenuPosition(triggerRect, menuWidth, measuredHeight, isRTL);
    setMenuStyle(nextStyle);
  }, [isRTL, menuWidth]);

  useLayoutEffect(() => {
    if (!open) {
      setMenuStyle(null);
      return undefined;
    }

    updateMenuPosition();

    const handleReposition = () => updateMenuPosition();
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, updateMenuPosition, query, filteredGroups.length]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return undefined;
    }

    const handlePointerDown = (event) => {
      const target = event.target;
      if (
        containerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleSelect = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
  };

  const showSearch = searchable && flatOptions.length > 6;

  const handleToggle = () => {
    setOpen((current) => {
      const nextOpen = !current;
      if (nextOpen && triggerRef.current) {
        const triggerRect = triggerRef.current.getBoundingClientRect();
        setMenuStyle(computeMenuPosition(triggerRect, menuWidth, 320, isRTL));
      }
      return nextOpen;
    });
  };

  const menu = open
    ? createPortal(
        <div
          id={`${menuId}-menu`}
          ref={menuRef}
          role="listbox"
          aria-label={label}
          style={{
            position: "fixed",
            top: menuStyle?.top ?? -9999,
            left: menuStyle?.left ?? -9999,
            width: menuStyle?.width ?? menuWidth,
            zIndex: 2000,
            visibility: menuStyle ? "visible" : "hidden",
          }}
          className="reports-filter-menu overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl ring-1 ring-slate-200/80 animate-slideDown dark:border-slate-700 dark:bg-slate-950 dark:ring-slate-700/80"
        >
          {showSearch ? (
            <div className="border-b border-slate-100 p-2 dark:border-slate-800">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900">
                <i className="fa-solid fa-magnifying-glass text-[11px] text-slate-400" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full border-0 bg-transparent text-[12px] text-slate-700 outline-none dark:text-slate-200"
                  autoFocus
                />
              </div>
            </div>
          ) : null}

          <div className="max-h-[min(320px,calc(100dvh-8rem))] overflow-y-auto py-1.5">
            {filteredGroups.length === 0 ? (
              <div className="px-4 py-6 text-center text-[12px] text-slate-500 dark:text-slate-400">
                {emptyLabel}
              </div>
            ) : (
              filteredGroups.map((group) => (
                <div key={group.label || "default"} className="px-1.5">
                  {group.label ? (
                    <div className="sticky top-0 z-10 bg-white/95 px-2.5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 backdrop-blur dark:bg-slate-950/95 dark:text-slate-500">
                      {group.label}
                    </div>
                  ) : null}

                  {group.items.map((item) => {
                    const isSelected = item.value === value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelect(item.value)}
                        className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                          isRTL ? "flex-row-reverse text-right" : ""
                        } ${
                          isSelected
                            ? "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
                            : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900"
                        }`}
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                          <OptionIcon kind={item.kind} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12px] font-semibold leading-snug">{item.label}</span>
                          {item.description ? (
                            <span className="mt-0.5 block text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                              {item.description}
                            </span>
                          ) : null}
                        </span>
                        {isSelected ? (
                          <i className="fa-solid fa-check mt-0.5 shrink-0 text-[11px] text-sky-500" aria-hidden="true" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      <div className="relative w-full min-w-0 shrink-0 sm:w-auto" ref={containerRef} dir={isRTL ? "rtl" : "ltr"}>
        <label className="sr-only" htmlFor={`${menuId}-trigger`}>
          {label}
        </label>
        <button
          ref={triggerRef}
          id={`${menuId}-trigger`}
          type="button"
          disabled={disabled || loading}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${menuId}-menu`}
          onClick={handleToggle}
          className={`${triggerClassName} ${isRTL ? "flex-row-reverse text-right" : "text-left"}`}
        >
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {triggerIcon || (selectedOption?.kind ? <OptionIcon kind={selectedOption.kind} /> : null)}
            <span className="truncate">
              {loading ? placeholder : selectedOption?.label || placeholder}
            </span>
          </span>
          <i
            className={`fa-solid fa-chevron-down shrink-0 text-[10px] text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
      </div>
      {menu}
    </>
  );
};

export default FilterDropdown;

import { useEffect, useId, useRef, useState } from "react";
import { FaCheck, FaChevronDown } from "react-icons/fa";
import { useLocaleDirection } from "../../../hooks/useLocaleDirection";
import AuthErrorMessage from "./AuthErrorMessage";

const AuthDropdown = ({
  label,
  value,
  onChange,
  options = [],
  placeholder = "",
  error,
  className = "",
  id: providedId,
}) => {
  const { isRTL } = useLocaleDirection();
  const generatedId = useId();
  const id = providedId || generatedId;
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);

  const selectedOption = options.find((option) => option.value === value);
  const displayLabel = selectedOption?.label || placeholder;

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleSelect = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
  };

  return (
    <div className={className} ref={rootRef}>
      {label ? (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-text-primary text-start">
          {label}
        </label>
      ) : null}

      <div className="relative">
        <button
          id={id}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className={`auth-dropdown-trigger flex w-full items-center justify-between rounded-lg border-[1.5px] bg-white py-[11px] text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 ${
            isRTL ? "flex-row-reverse px-3.5 text-right" : "px-3.5 text-left"
          } ${
            error ? "border-danger focus:ring-danger/20" : open ? "border-primary" : "border-border focus:border-primary"
          }`}
        >
          <span className={selectedOption ? "text-text-primary" : "text-text-tertiary"}>{displayLabel}</span>
          <FaChevronDown
            className={`text-[11px] text-text-tertiary transition-transform duration-200 ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>

        {open ? (
          <ul
            role="listbox"
            aria-labelledby={id}
            className={`auth-dropdown-menu absolute z-30 mt-1.5 max-h-56 w-full overflow-auto rounded-lg border border-border bg-white py-1 shadow-md ${
              isRTL ? "text-right" : "text-left"
            }`}
          >
            {options.map((option) => {
              const selected = option.value === value;

              return (
                <li key={option.value || "__empty"} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => handleSelect(option.value)}
                    className={`flex w-full items-center justify-between px-3.5 py-2.5 text-[13px] transition-colors hover:bg-primary-light ${
                      isRTL ? "flex-row-reverse text-right" : "text-left"
                    } ${selected ? "bg-primary-light font-semibold text-primary" : "text-text-primary"}`}
                  >
                    <span>{option.label}</span>
                    {selected ? <FaCheck className="text-[10px]" aria-hidden="true" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>

      <AuthErrorMessage compact className="mt-1.5" id={error ? `${id}-error` : undefined} role="alert">
        {error}
      </AuthErrorMessage>
    </div>
  );
};

export default AuthDropdown;

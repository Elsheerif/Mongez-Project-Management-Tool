import { FaChevronDown } from "react-icons/fa";
import { useLocaleDirection } from "../../../hooks/useLocaleDirection";
import AuthErrorMessage from "./AuthErrorMessage";

const AuthSelect = ({
  label,
  error,
  className = "",
  selectClassName = "",
  id,
  children,
  ...props
}) => {
  const { isRTL } = useLocaleDirection();

  const selectClasses = [
    "auth-select w-full cursor-pointer appearance-none rounded-lg border-[1.5px] bg-white py-[11px] text-sm text-start transition-all focus:outline-none focus:ring-2 focus:ring-primary/20",
    isRTL ? "pl-3.5 pr-9" : "pl-3.5 pr-9",
    error ? "border-danger focus:ring-danger/20" : "border-border focus:border-primary",
    selectClassName,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className}>
      {label ? (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-text-primary text-start">
          {label}
        </label>
      ) : null}

      <div className="relative">
        <select
          id={id}
          className={selectClasses}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          {...props}
        >
          {children}
        </select>
        <FaChevronDown
          className={`pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 text-[11px] text-text-tertiary ${
            isRTL ? "left-3.5" : "right-3.5"
          }`}
          aria-hidden="true"
        />
      </div>

      <AuthErrorMessage compact className="mt-1.5" id={error ? `${id}-error` : undefined} role="alert">
        {error}
      </AuthErrorMessage>
    </div>
  );
};

export default AuthSelect;

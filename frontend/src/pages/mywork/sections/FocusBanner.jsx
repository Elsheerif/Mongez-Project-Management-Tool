import { useTranslation } from "react-i18next";
import Button from "../../../components/ui/Button";
import useLocaleDirection from "../../../hooks/useLocaleDirection";

const FocusBanner = ({ criticalTask, onFocusStart }) => {
  const { t } = useTranslation();
  const { dir, isRtl } = useLocaleDirection();
  const dueLabel = criticalTask.due
    ? t("myWorkPage.dueLabel", { value: criticalTask.due })
    : "";

  return (
    <div
      className={`mb-6 flex flex-col gap-4 rounded-xl bg-gradient-to-r from-indigo-500 to-sky-500 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5 ${
        isRtl ? "text-right" : "text-left"
      }`}
      role="region"
      aria-label={t("myWorkPage.focusMode")}
      dir={dir}
    >
      <div className="min-w-0">
        <h3 className="mb-1 flex items-center gap-2 text-[16px] font-bold text-white">
          <i className="fa-solid fa-crosshairs" aria-hidden="true" />
          {t("myWorkPage.focusMode")}
        </h3>
        <p className="break-words text-[13px] leading-relaxed text-white/85">
          {t("myWorkPage.criticalTask")}{" "}
          <strong className="text-white">{criticalTask.name}</strong>
          {criticalTask.due && ` - ${dueLabel}`}
        </p>
      </div>
      <Button variant="focus-white" size="md" onClick={onFocusStart} className="min-h-10 w-full shrink-0 sm:w-auto">
        <i className="fa-solid fa-play text-[11px]" aria-hidden="true" />
        {t("myWorkPage.startFocus")}
      </Button>
    </div>
  );
};

export default FocusBanner;

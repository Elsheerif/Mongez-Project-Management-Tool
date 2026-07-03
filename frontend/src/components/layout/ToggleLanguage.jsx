import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { flushSync } from "react-dom";
import Button from "../ui/Button";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import { runLanguageTransition } from "../../utils/languageTransition";

function resolveLanguageCode(language, i18n) {
  return String(language || i18n.resolvedLanguage || i18n.language || "en").slice(0, 2);
}

const ToggleLanguage = ({ setLanguage, language }) => {
  const { isRTL } = useLocaleDirection();
  const { i18n } = useTranslation();
  const [activeLanguage, setActiveLanguage] = useState(() => resolveLanguageCode(language, i18n));

  useEffect(() => {
    setActiveLanguage(resolveLanguageCode(language, i18n));
  }, [i18n.language, i18n.resolvedLanguage, language]);

  const isArabic = activeLanguage === "ar";

  const toggleLanguage = () => {
    const nextLanguage = isArabic ? "en" : "ar";
    const root = document.documentElement;

    const applyLanguageChange = async () => {
      await i18n.changeLanguage(nextLanguage);

      root.dir = nextLanguage === "ar" ? "rtl" : "ltr";
      root.lang = nextLanguage;
      window.localStorage.setItem("mongez.language", nextLanguage);

      flushSync(() => {
        setActiveLanguage(nextLanguage);
        if (setLanguage) {
          setLanguage(nextLanguage);
        }
      });
    };

    runLanguageTransition(nextLanguage, applyLanguageChange);
  };

  return (
    <Button
      type="button"
      onClick={toggleLanguage}
      size="sm"
      aria-label={isArabic ? "Switch to English" : "Switch to Arabic"}
      className={`border-none hover:bg-sky-50 ${isRTL ? "flex-row-reverse" : ""}`}
    >
      <span className={`text-[11px] font-semibold transition-colors ${!isArabic ? "text-sky-600" : "text-slate-400"}`}>
        EN
      </span>

      <span
        role="presentation"
        className={`relative h-5 w-10 shrink-0 rounded-full transition-colors duration-300 ${
          isArabic ? "bg-sky-500" : "bg-slate-300"
        }`}
      >
        <span
          className="absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-300 ease-out"
          style={{ transform: isArabic ? "translateX(1.25rem)" : "translateX(0)" }}
        />
      </span>

      <span className={`text-[11px] font-semibold transition-colors ${isArabic ? "text-sky-600" : "text-slate-400"}`}>
        AR
      </span>
    </Button>
  );
};

export default ToggleLanguage;

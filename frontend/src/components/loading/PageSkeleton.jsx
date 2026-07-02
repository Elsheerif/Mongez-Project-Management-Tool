import { useTranslation } from "react-i18next";
import PremiumSpinner from "./PremiumSpinner";

export default function PageSkeleton({ label }) {
  const { t } = useTranslation();

  return (
    <div className="route-skeleton">
      <PremiumSpinner label={label || t("authUi.loadingWorkspace")} fullScreen />
      <p className="sr-only">{label || t("authUi.loadingWorkspace")}</p>
    </div>
  );
}

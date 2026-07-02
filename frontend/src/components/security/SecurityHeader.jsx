import { useTranslation } from "react-i18next";

const SecurityHeader = () => {
    const { t } = useTranslation();

    return (
        <header className="settings-header">
            <div>
                <p className="settings-eyebrow">{t("settings.title", { defaultValue: "Settings" })}</p>
                <h1 className="settings-title">{t("securityPage.title")}</h1>
                <p className="settings-subtitle">{t("securityPage.subtitle")}</p>
            </div>
        </header>
    );
};

export default SecurityHeader;

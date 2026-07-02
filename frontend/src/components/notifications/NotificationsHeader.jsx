import { useTranslation } from "react-i18next";

const NotificationsHeader = () => {
    const { t } = useTranslation();

    return (
        <header className="settings-header">
            <p className="settings-eyebrow">{t("settings.title", { defaultValue: "Settings" })}</p>
            <h1 className="settings-title">{t("notificationsPage.title")}</h1>
            <p className="settings-subtitle">{t("notificationsPage.subtitle")}</p>
        </header>
    );
};

export default NotificationsHeader;

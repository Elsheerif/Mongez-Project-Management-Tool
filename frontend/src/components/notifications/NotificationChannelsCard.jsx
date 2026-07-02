import NotificationChannelsTable from "./NotificationChannelTable";
import { useTranslation } from "react-i18next";

const NotificationChannelsCard = ({ settings, onToggle, loading, }) => {
    const { t } = useTranslation();

    if (loading) {
        return (
            <div className="notif-section" role="status">
                {t("common.loading", { defaultValue: "Loading..." })}
            </div>
        );
    }

    return (
        <section className="notif-section" aria-labelledby="notification-channels-title">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800/70 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h2 id="notification-channels-title" className="flex items-center gap-2 text-lg font-black tracking-tight text-slate-900 dark:text-slate-100">
                        <span className="grid h-9 w-9 place-items-center rounded-2xl bg-indigo-50 text-indigo-500 dark:bg-indigo-500/10 dark:text-indigo-300">
                            <i className="fa-solid fa-sliders" aria-hidden="true"></i>
                        </span>
                        {t("notificationsPage.deliveryChannels", { defaultValue: "Delivery Channels" })}
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                        {t("notificationsPage.deliveryChannelsDescription", {
                            defaultValue: "Toggle which channels receive each notification type. External channels require integration setup.",
                        })}
                    </p>
                </div>
                <span className="inline-flex w-fit items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
                    {settings.length} {t("notificationsPage.events", { defaultValue: "events" })}
                </span>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800">
                <NotificationChannelsTable settings={settings} onToggle={onToggle}/>
            </div>
        </section>
    );
};

export default NotificationChannelsCard;

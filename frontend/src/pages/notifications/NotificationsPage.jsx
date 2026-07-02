import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import NotificationsHeader from "../../components/notifications/NotificationsHeader";
import NotificationChannelsCard from "../../components/notifications/NotificationChannelsCard";
import QuietHoursCard from "../../components/notifications/QuietHoursCard";
import NotificationSkeleton from "../../components/notifications/NotificationSkeleton";
import MessagingLinkingCard from "../../components/notifications/MessagingLinkingCard";

import { useAppContext } from "../AppContext";
import { useIntegrationStatusesQuery } from "../../hooks/useSettingsQueries";
import { useNotificationSettings } from "../../hooks/api/notifications/useNotificationSettings";
import { useNotificationMutations } from "../../hooks/api/notifications/useNotificationMutations";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";

const notificationsPath = [
    { name: "Settings", color: "text-slate-400", ref: "/settings" },
    { name: "Notifications", color: "text-slate-800", ref: "/settings/notifications" },
];

const NotificationsPage = ({ setPath }) => {
    const { dir, isRTL } = useLocaleDirection();

    useEffect(() => {
        setPath?.(notificationsPath);
    }, [setPath]);

    const { activeSpaceId } = useAppContext();
    const statusesQuery = useIntegrationStatusesQuery(activeSpaceId);
    const {
        data,
        isLoading,
        error,
    } = useNotificationSettings();

    const {
        updateChannel,
        updateQuietHours,
    } = useNotificationMutations();
    const settingsData = data?.data ?? data;

    const handleToggleChannel = (
        id,
        channel,
        enabled
    ) => {
        updateChannel({
            id,
            channel,
            enabled,
        });
    };

    const handleToggleQuietHours = (enabled) => {
        updateQuietHours({
            ...settingsData?.quietHours,
            enabled,
        });
    };

    const handleChangeStartTime = (startTime) => {
        updateQuietHours({
            ...settingsData?.quietHours,
            startTime,
        });
    };

    const handleChangeEndTime = (endTime) => {
        updateQuietHours({
            ...settingsData?.quietHours,
            endTime,
        });
    };

    const handleToggleWeekend = (
        weekendNotifications
    ) => {
        updateQuietHours({
            ...settingsData?.quietHours,
            weekendNotifications,
        });
    };
    const { t } = useTranslation();

    return (
        <div className={`mx-auto max-w-6xl px-6 py-6 space-y-6 animate-fadeIn ${isRTL ? "text-right" : "text-left"}`}>
            {isLoading ? (
                <NotificationSkeleton />
            ) : error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-600">
                    {t("notificationsPage.loadFailed")}
                </div>
            ) : (
                <>
                    <NotificationsHeader />

                    <NotificationChannelsCard
                        settings={settingsData?.channels ?? []}
                        onToggle={handleToggleChannel}
                        loading={false}
                    />

                    <QuietHoursCard
                        settings={
                            settingsData?.quietHours ?? {
                                enabled: false,
                                startTime: "22:00",
                                endTime: "07:00",
                                weekendNotifications: false,
                            }
                        }
                        loading={false}
                        onToggleQuietHours={
                            handleToggleQuietHours
                        }
                        onChangeStartTime={
                            handleChangeStartTime
                        }
                        onChangeEndTime={
                            handleChangeEndTime
                        }
                        onToggleWeekend={
                            handleToggleWeekend
                        }
                    />

                    <section className="pt-4 border-t border-slate-200 dark:border-slate-800" aria-labelledby="delivery-channel-linking-title">
                        <h2 id="delivery-channel-linking-title" className="mb-4 text-xs font-black uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
                            {t("notificationsPage.deliveryChannelsLinking", { defaultValue: "Delivery Channels Linking" })}
                        </h2>
                        <MessagingLinkingCard
                            spaceId={activeSpaceId}
                            telegramStatus={statusesQuery.data?.telegram}
                            whatsappStatus={statusesQuery.data?.whatsapp}
                            onRefetch={() => statusesQuery.refetch()}
                        />
                    </section>
                </>
            )}
        </div>
    );
};

export default NotificationsPage;

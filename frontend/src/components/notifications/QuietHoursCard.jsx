import ToggleSwitch from "./ToggleSwitch";
import { useTranslation } from "react-i18next";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";

const QuietHoursCard = ({
    settings,
    onToggleQuietHours,
    onChangeStartTime,
    onChangeEndTime,
    onToggleWeekend,
    loading,
}) => {
    const { t } = useTranslation();
    const { isRTL } = useLocaleDirection();
    return (
        <section className="notif-section" dir={isRTL ? "rtl" : "ltr"} aria-labelledby="quiet-hours-title">
            <div className={`flex items-start gap-3 border-b border-slate-100 pb-4 dark:border-slate-800/70 ${isRTL ? "flex-row-reverse" : ""}`}>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-500 dark:bg-indigo-500/10 dark:text-indigo-300">
                    <i className="fa-solid fa-moon" aria-hidden="true"></i>
                </span>
                <div>
                    <h2 id="quiet-hours-title" className="text-lg font-black tracking-tight text-slate-900 dark:text-slate-100">
                        {t("notificationsPage.quietHoursTitle")}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                        {t("notificationsPage.quietHoursDescription")}
                    </p>
                </div>
            </div>

            <div className={`flex flex-col gap-4 border-b border-slate-100 py-5 dark:border-slate-800/60 sm:flex-row sm:items-center sm:justify-between ${isRTL ? "sm:flex-row-reverse" : ""}`}>
                <div className="max-w-2xl">
                    <h4 className="font-semibold text-slate-800 dark:text-slate-200">
                        {t("notificationsPage.enableQuietHours")}
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        {t("notificationsPage.enableQuietHoursDescription")}
                    </p>
                </div>

                <ToggleSwitch
                    checked={settings.enabled}
                    onChange={onToggleQuietHours}
                    disabled={loading}
                    label={t("notificationsPage.enableQuietHours")}
                />
            </div>

            <div className={`flex flex-col gap-4 border-b border-slate-100 py-5 dark:border-slate-800/60 lg:flex-row lg:items-center lg:justify-between ${isRTL ? "lg:flex-row-reverse" : ""}`}>
                <div className="max-w-2xl">
                    <h4 className="font-semibold text-slate-800 dark:text-slate-200">
                        {t("notificationsPage.quietHoursSchedule")}
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        {t("notificationsPage.quietHoursScheduleDescription")}
                    </p>
                </div>

                <div className={`flex flex-wrap items-center gap-2 ${isRTL ? "flex-row-reverse" : ""}`}>
                    <select
                        value={settings.startTime}
                        onChange={(e) =>
                            onChangeStartTime(e.target.value)
                        }
                        disabled={loading}
                        aria-label={t("notificationsPage.quietHoursStart", { defaultValue: "Quiet hours start time" })}
                        className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800 outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    >
                        <option value="20:00">8:00 PM</option>
                        <option value="21:00">9:00 PM</option>
                        <option value="22:00">10:00 PM</option>
                        <option value="23:00">11:00 PM</option>
                    </select>

                    <span className="text-slate-400 dark:text-slate-500">{t("notificationsPage.between")}</span>

                    <select
                        value={settings.endTime}
                        onChange={(e) =>
                            onChangeEndTime(e.target.value)
                        }
                        disabled={loading}
                        aria-label={t("notificationsPage.quietHoursEnd", { defaultValue: "Quiet hours end time" })}
                        className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800 outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    >
                        <option value="07:00">7:00 AM</option>
                        <option value="08:00">8:00 AM</option>
                        <option value="09:00">9:00 AM</option>
                    </select>
                </div>
            </div>

            <div className={`flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between ${isRTL ? "sm:flex-row-reverse" : ""}`}>
                <div className="max-w-2xl">
                    <h4 className="font-semibold text-slate-800 dark:text-slate-200">
                        {t("notificationsPage.weekendNotifications")}
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        {t("notificationsPage.weekendDescription")}
                    </p>
                </div>

                <ToggleSwitch
                    checked={settings.weekendNotifications}
                    onChange={onToggleWeekend}
                    disabled={loading}
                    label={t("notificationsPage.weekendNotifications")}
                />
            </div>
        </section>
    );
};

export default QuietHoursCard;

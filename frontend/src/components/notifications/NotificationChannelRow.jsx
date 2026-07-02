import ToggleSwitch from "./ToggleSwitch";
import { useTranslation } from "react-i18next";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";

const NotificationChannelsRow = ({ setting, onToggle }) => {
  const { t } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const {
    id,
    label,
    inApp,
    email,
    whatsapp,
    telegram,
  } = setting;

  return (
    <tr className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/30">
      <td className={`sticky ${isRTL ? "right-0" : "left-0"} z-10 bg-white px-4 py-4 text-sm font-bold text-slate-800 dark:bg-slate-900 dark:text-slate-200`}>
        {label}
      </td>

      <td className="px-4 py-3 text-center">
        <ToggleSwitch
          checked={inApp}
          label={t("notificationsPage.toggleChannel", { channel: t("notificationsPage.inApp"), event: label, defaultValue: `Toggle in-app notifications for ${label}` })}
          onChange={(checked) => onToggle(id, "inApp", checked)}
        />
      </td>

      <td className="px-4 py-3 text-center">
        <ToggleSwitch
          checked={email}
          label={t("notificationsPage.toggleChannel", { channel: t("notificationsPage.email"), event: label, defaultValue: `Toggle email notifications for ${label}` })}
          onChange={(checked) => onToggle(id, "email", checked)}
        />
      </td>

      <td className="px-4 py-3 text-center">
        <ToggleSwitch
          checked={whatsapp}
          label={t("notificationsPage.toggleChannel", { channel: t("notificationsPage.whatsapp"), event: label, defaultValue: `Toggle WhatsApp notifications for ${label}` })}
          onChange={(checked) => onToggle(id, "whatsapp", checked)}
        />
      </td>

      <td className="px-4 py-3 text-center">
        <ToggleSwitch
          checked={telegram}
          label={t("notificationsPage.toggleChannel", { channel: t("notificationsPage.telegram"), event: label, defaultValue: `Toggle Telegram notifications for ${label}` })}
          onChange={(checked) => onToggle(id, "telegram", checked)}
        />
      </td>
    </tr>
  );
};

export default NotificationChannelsRow;

import { NavLink } from "react-router";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocaleDirection } from "../../../hooks/useLocaleDirection";
import ThemeSwitch from "../../../components/common/ThemeSwitch";
import { useAppContext } from "../../AppContext";
import { canAccessWorkspaceNavItem } from "../../../lib/permissions";

const SETTINGS_NAV = {
  personal: [
    { id: "profile", href: "/settings", icon: "fa-regular fa-user", label: "My Profile" },
    { id: "notifications", href: "/settings/notifications", icon: "fa-regular fa-bell", label: "Notifications" },
    { id: "security", href: "/settings/security", icon: "fa-solid fa-shield-halved", label: "Security" },
  ],
  workspace: [
    { id: "members", href: "/settings/members", icon: "fa-solid fa-users", requiredPermission: ["read", "member"] },
    { id: "trash", href: "/settings/trash", icon: "fa-solid fa-trash-can", requiredFlag: "canAccessTrash" },
    { id: "workspace-data", href: "/settings/workspace-data", icon: "fa-solid fa-file-export", requiredFlag: "canExportWorkspace" },
    { id: "billing", href: "/settings/billing", icon: "fa-solid fa-credit-card", requiredFlag: "canManageBilling" },
    { id: "integrations", href: "/settings/integrations", icon: "fa-solid fa-plug", requiredFlag: "canManageIntegrations" },
    { id: "reports", href: "/reports", icon: "fa-solid fa-chart-line", requiredPermission: ["read", "analytics"] },
    { id: "audit", href: "/settings/audit-log", icon: "fa-solid fa-clock-rotate-left", requiredFlag: "canReadAudit" },
  ],
};

const SettingsSidebar = ({ activeId = "profile" }) => {
  const { t } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const { capabilities } = useAppContext();

  const workspaceItems = useMemo(
    () => SETTINGS_NAV.workspace.filter((item) => canAccessWorkspaceNavItem(item, capabilities)),
    [capabilities],
  );

  return (
    <nav className={`settings-sidebar ${isRTL ? "text-right" : "text-left"}`} aria-label={t("settingsSidebar.aria")} dir={isRTL ? "rtl" : "ltr"}>
      <div>
        <div className="settings-group-title">
          {t("settingsSidebar.personal")}
        </div>
        <div className="settings-nav">
          {SETTINGS_NAV.personal.map((item) => (
            <SettingsSidebarItem key={item.id} item={item} active={activeId === item.id} />
          ))}
        </div>
      </div>

      {workspaceItems.length ? (
        <div>
          <div className="settings-group-title">
            {t("settingsSidebar.workspace")}
            <span className="pro-badge">{t("settingsSidebar.pro")}</span>
          </div>
          <div className="settings-nav">
            {workspaceItems.map((item) => (
              <SettingsSidebarItem key={item.id} item={item} active={activeId === item.id} />
            ))}
          </div>
        </div>
      ) : null}

      <div className="settings-nav border-t border-slate-200 pt-4 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-200">
        <ThemeSwitch />
      </div>
    </nav>
  );
};

export default SettingsSidebar;

function SettingsSidebarItem({ item, active }) {
  const { t } = useTranslation();
  const label = item.labelKey ? t(item.labelKey) : t(`settingsSidebar.items.${item.id}`);

  return (
    <NavLink
      to={item.href}
      end={item.href === "/settings"}
      className={({ isActive }) => `settings-nav-item ${active || isActive ? "active" : ""}`}
      aria-current={active ? "page" : undefined}
    >
      <i className={item.icon} aria-hidden="true" />
      {label}
    </NavLink>
  );
}

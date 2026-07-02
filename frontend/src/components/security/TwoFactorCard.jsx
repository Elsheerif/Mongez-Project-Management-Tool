import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { get2FAStatus } from "../../services/api/securityService";
import EnableTwoFactorModal from "./EnableTwoFactorModal";
import DisableTwoFactorModal from "./DisableTwoFactorModal";
import useLocaleDirection from "../../hooks/useLocaleDirection";

const TwoFactorCard = () => {
const { t } = useTranslation();
const { dir } = useLocaleDirection();

const [enabled, setEnabled] = useState(false);
const [loading, setLoading] = useState(false);
const [error, setError] = useState("");
const [showEnableModal, setShowEnableModal] = useState(false);
const [showDisableModal, setShowDisableModal] = useState(false);

const loadStatus = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
        const status = await get2FAStatus();
        setEnabled(Boolean(status?.enabled));
    } catch (err) {
        console.error(err);
        setError(t("securityPage.twoFactor.loadFailed"));
    } finally {
        setLoading(false);
    }
}, [t]);

useEffect(() => {
    loadStatus();
}, [loadStatus]);

const handleToggle2FA = async () => {
    if (enabled) {
        setShowDisableModal(true);
    } else {
        setShowEnableModal(true);
    }
};

return (
    <>
    <div className="security-section" dir={dir}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
                <div className="security-section-title flex items-center gap-3 text-base font-black text-slate-900 dark:text-slate-100 mb-2">
                    <i className={`fa-solid fa-shield-halved ${enabled ? "text-emerald-500" : "text-slate-400"}`}></i>
                    <span>{t("securityPage.twoFactor.title")}</span>
                    {enabled ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/30 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/30">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                            {t("securityPage.twoFactor.active", { defaultValue: "Active" })}
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-700/30 px-2.5 py-0.5 text-xs font-bold text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
                            {t("securityPage.twoFactor.inactive", { defaultValue: "Inactive" })}
                        </span>
                    )}
                </div>
                
                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">{t("securityPage.twoFactor.requireApp")}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xl">{t("securityPage.twoFactor.description")}</p>
            </div>
            
            <div className="flex items-center">
                {enabled ? (
                    <button 
                        type="button" 
                        className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-red-200 px-5 py-2.5 text-xs font-black text-red-600 transition-all duration-200 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/20"
                        disabled={loading} 
                        onClick={handleToggle2FA}
                    > 
                        {loading ? t("securityPage.twoFactor.waiting") : t("securityPage.twoFactor.disable")} 
                    </button>
                ) : (
                    <button 
                        type="button" 
                        className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-5 py-2.5 text-xs font-black text-white transition-all duration-200 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={loading} 
                        onClick={handleToggle2FA}
                    > 
                        {loading ? t("securityPage.twoFactor.waiting") : t("securityPage.twoFactor.enable")} 
                    </button>
                )}
            </div>
        </div>
        {error && <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-500/30 dark:bg-red-900/20 dark:text-red-300">{error}</p>}
    </div>

    {showEnableModal && (<EnableTwoFactorModal onClose={() => setShowEnableModal(false)} onSuccess={() => {setShowEnableModal(false); setEnabled(true);}} />)}

    {showDisableModal && (<DisableTwoFactorModal onClose={() => setShowDisableModal(false)} onSuccess={() => {setShowDisableModal(false); setEnabled(false);}} />)}
    
    </>
);
};

export default TwoFactorCard;

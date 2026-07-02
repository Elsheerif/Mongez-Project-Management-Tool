import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { disable2FA, enable2FA } from "../../services/api/securityService";
import useLocaleDirection from "../../hooks/useLocaleDirection";

const DisableTwoFactorModal = ({ onClose, onSuccess }) => {
    const { t } = useTranslation();
    const { dir } = useLocaleDirection();
    const [code, setCode] = useState("");
    const [error, setError] = useState("");
    const [info, setInfo] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const requestDisableCode = async () => {
            setLoading(true);
            setError("");
            try {
                const data = await enable2FA();
                setInfo(data?.secret || t("securityPage.modals.codeSent", { defaultValue: "We sent a security code to your email." }));
            } catch (err) {
                console.error(err);
                setError(err.response?.data?.message || t("securityPage.modals.startFailed"));
            } finally {
                setLoading(false);
            }
        };

        requestDisableCode();
    }, [t]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!code.trim() || code.trim().length !== 6) {
            setError(t("securityPage.modals.validCode"));
            return;
        }

        setLoading(true);

        try {
            await disable2FA(code.trim());
            onSuccess();
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error?.message || t("securityPage.modals.disableFailed"));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4" dir={dir}>
            <div className="w-full max-w-md rounded-[28px] border border-slate-100 bg-white p-6 shadow-2xl dark:border-slate-700/50 dark:bg-slate-800 dark:text-slate-100 transition-all duration-300">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/50 pb-4 mb-5">
                    <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <i className="fa-solid fa-shield-halved text-red-500"></i>
                        {t("securityPage.modals.disableTitle")}
                    </h3>
                    <button type="button" onClick={onClose} className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition hover:text-slate-600 dark:hover:text-slate-200">
                        <i className="fa-solid fa-xmark text-sm"></i>
                    </button>
                </div>

                <form className="space-y-6" onSubmit={handleSubmit}>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {t("securityPage.modals.disableWarning")}
                    </p>
                    
                    {info && (
                        <div className="inline-flex w-full items-center gap-2 rounded-xl bg-red-50 dark:bg-red-900/10 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300 border border-red-100 dark:border-red-900/30">
                            <i className="fa-solid fa-envelope text-sm"></i>
                            {info}
                        </div>
                    )}

                    <div className="space-y-2.5 text-center">
                        <label className="block text-start text-xs font-bold uppercase tracking-wider text-slate-500">{t("securityPage.modals.verificationCode")}</label>
                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            autoFocus
                            placeholder="0 0 0 0 0 0"
                            className="w-full tracking-[0.25em] text-center font-mono text-2xl font-black rounded-2xl border border-slate-200 bg-slate-50 dark:bg-slate-900/50 dark:border-slate-700 dark:text-white px-4 py-3.5 outline-none transition focus:border-transparent focus:ring-2 focus:ring-red-400"
                            value={code}
                            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                        />
                        {error && <p className="text-xs text-red-500 text-start font-medium pt-1">{error}</p>}
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="cursor-pointer rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-900 transition-colors"
                        >
                            {t("securityPage.modals.cancel")}
                        </button>
                        <button
                            type="submit"
                            disabled={loading || code.length !== 6}
                            className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? t("securityPage.modals.disabling") : t("securityPage.modals.disable")}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default DisableTwoFactorModal;

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { enable2FA, verify2FA } from "../../services/api/securityService";
import useLocaleDirection from "../../hooks/useLocaleDirection";

const EnableTwoFactorModal = ({ onClose, onSuccess }) => {
    const { t } = useTranslation();
    const { dir } = useLocaleDirection();
    
    const [step, setStep] = useState("loading"); 
    const [qrCode, setQrCode] = useState("");
    const [secret, setSecret] = useState("");
    const [code, setCode] = useState("");
    const [error, setError] = useState("");
    const [verifying, setVerifying] = useState(false);
    
    // Resend states
    const [resendCountdown, setResendCountdown] = useState(0);
    const [resendMessage, setResendMessage] = useState("");
    const [resending, setResending] = useState(false);

    useEffect(() => {
        const startEnrollment = async () => {
            try {
                const data = await enable2FA();
                setQrCode(data?.qrCode || "");
                setSecret(data?.secret || "");
                setStep("verify");
            } catch (err) {
                console.error(err);
                setError(err.response?.data?.error?.message || t("securityPage.modals.startFailed"));
                setStep("error");
            }
        };

        startEnrollment();
    }, [t]);

    // Countdown effect
    useEffect(() => {
        if (resendCountdown <= 0) return;
        const timer = setTimeout(() => {
            setResendCountdown(prev => prev - 1);
        }, 1000);
        return () => clearTimeout(timer);
    }, [resendCountdown]);

    const handleResend = async () => {
        if (resending || resendCountdown > 0) return;
        setResending(true);
        setError("");
        setResendMessage("");
        try {
            await enable2FA();
            setResendCountdown(60);
            setResendMessage(t("securityPage.modals.codeResent", { defaultValue: "Verification code resent successfully!" }));
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error?.message || t("securityPage.modals.resendFailed", { defaultValue: "Failed to resend code. Please try again." }));
        } finally {
            setResending(false);
        }
    };

    const handleVerify = async (e) => { 
        e.preventDefault();
        setError("");
        setResendMessage("");

        if (!code.trim() || code.trim().length !== 6) {
            setError(t("securityPage.modals.validCode"));
            return;
        }

        setVerifying(true);

        try {
            await verify2FA(code.trim());
            setStep("success");
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error?.message || t("securityPage.modals.verifyFailed"));
        } finally {
            setVerifying(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4" dir={dir}>
            <div className="w-full max-w-md rounded-[28px] border border-slate-100 bg-white p-6 shadow-2xl dark:border-slate-700/50 dark:bg-slate-800 dark:text-slate-100 transition-all duration-300">
                
                {/* Header: Hide in success state */}
                {step !== "success" && (
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/50 pb-4 mb-5">
                        <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                            <i className="fa-solid fa-shield-halved text-sky-500"></i>
                            {t("securityPage.modals.enableTitle")}
                        </h3>
                        <button type="button" onClick={onClose} className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition hover:text-slate-600 dark:hover:text-slate-200">
                            <i className="fa-solid fa-xmark text-sm"></i>
                        </button>
                    </div>
                )}

                {step === "loading" && (
                    <div className="flex flex-col items-center justify-center py-10 space-y-4">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-sky-500"></div>
                        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{t("securityPage.modals.settingUp")}</p>
                    </div>
                )}

                {step === "error" && (
                    <div className="space-y-4 py-4 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 dark:bg-red-900/10">
                            <i className="fa-solid fa-triangle-exclamation text-xl text-red-500"></i>
                        </div>
                        <h4 className="text-base font-bold text-slate-900 dark:text-white">Setup Failed</h4>
                        <p className="text-sm text-red-500">{error}</p>
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full cursor-pointer rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-900 transition-colors"
                        >
                            {t("securityPage.modals.close")}
                        </button>
                    </div>
                )}

                {step === "verify" && (
                    <form className="space-y-6" onSubmit={handleVerify}>
                        <div className="space-y-2.5">
                            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                {t("securityPage.modals.emailDescription", { defaultValue: "Two-Factor Authentication (2FA) adds an extra layer of security. We have sent a 6-digit verification code to your email." })}
                            </p>
                            
                            {/* Masked Email info retrieved from backend */}
                            {secret && secret.includes("@") && (
                                <div className="inline-flex items-center gap-2 rounded-xl bg-sky-50 dark:bg-sky-900/20 px-3.5 py-2 text-xs font-semibold text-sky-700 dark:text-sky-300">
                                    <i className="fa-solid fa-envelope"></i>
                                    {secret}
                                </div>
                            )}
                        </div>

                        {/* Passcode input field */}
                        <div className="space-y-2.5 text-center">
                            <label className="block text-start text-xs font-bold uppercase tracking-wider text-slate-500">{t("securityPage.modals.verificationCode")}</label>
                            
                            <div className="relative">
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    autoFocus
                                    placeholder="0 0 0 0 0 0"
                                    className="w-full tracking-[0.25em] text-center font-mono text-2xl font-black rounded-2xl border border-slate-200 bg-slate-50 dark:bg-slate-900/50 dark:border-slate-700 dark:text-white px-4 py-3.5 outline-none transition focus:border-transparent focus:ring-2 focus:ring-sky-400"
                                    value={code}
                                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                                />
                            </div>

                            {/* Resend actions & status alerts */}
                            <div className="flex items-center justify-between pt-1">
                                <div>
                                    {resendMessage && <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">{resendMessage}</p>}
                                    {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
                                </div>

                                {resendCountdown > 0 ? (
                                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                                        Resend in {resendCountdown}s
                                    </span>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={resending}
                                        onClick={handleResend}
                                        className="text-xs font-bold text-sky-500 hover:text-sky-600 dark:text-sky-400 dark:hover:text-sky-300 hover:underline transition disabled:opacity-50"
                                    >
                                        {resending ? "Resending..." : "Resend code"}
                                    </button>
                                )}
                            </div>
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
                                disabled={verifying || code.length !== 6}
                                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {verifying ? t("securityPage.modals.verifying") : t("securityPage.modals.verifyEnable")}
                            </button>
                        </div>
                    </form>
                )}

                {step === "success" && (
                    <div className="space-y-6 py-6 text-center animate-fade-in">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-900/10">
                            <i className="fa-solid fa-circle-check text-4xl text-emerald-500 animate-bounce"></i>
                        </div>
                        
                        <div className="space-y-2">
                            <h4 className="text-xl font-black text-slate-900 dark:text-white">
                                {t("securityPage.modals.successTitle", { defaultValue: "2FA Enabled Successfully" })}
                            </h4>
                            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed px-2">
                                {t("securityPage.modals.successDescription", { defaultValue: "Your account is now protected with Two-Factor Authentication. The next time you sign in, you'll need to enter the code sent to your email." })}
                            </p>
                        </div>

                        <div className="pt-2">
                            <button
                                type="button"
                                onClick={onSuccess}
                                className="w-full flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:shadow-md"
                            >
                                {t("securityPage.modals.done", { defaultValue: "Done" })}
                            </button>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};

export default EnableTwoFactorModal;

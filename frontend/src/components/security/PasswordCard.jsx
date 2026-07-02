import { useState } from "react";
import { useTranslation } from "react-i18next";
import { changePassword } from "../../services/api/securityService";
import useLocaleDirection from "../../hooks/useLocaleDirection";

const PasswordCard = () => {
const { t } = useTranslation();
const { dir } = useLocaleDirection();
const [currentPassword, setCurrentPassword] = useState("");
const [newPassword, setNewPassword] = useState("");
const [confirmPassword, setConfirmPassword] = useState("");

const [errors, setErrors] = useState({});
const [success, setSuccess] = useState("");
const [loading, setLoading] = useState(false);

const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSuccess("");
    
    const newErrors = {};
    
    if (!currentPassword.trim()) {
        newErrors.currentPassword = t("securityPage.password.currentRequired");
    }
    
    if (!newPassword.trim()) {
        newErrors.newPassword = t("securityPage.password.nextRequired");
    } else if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/\d/.test(newPassword)) {
        newErrors.newPassword = t("securityPage.password.rules");
    }
    
    if (!confirmPassword.trim()) {
        newErrors.confirmPassword = t("securityPage.password.confirmRequired");
    } else if (newPassword !== confirmPassword) {
        newErrors.confirmPassword = t("securityPage.password.mismatch");
    }
    
    if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        return;
    }
    
    setLoading(true);

    try{
        await changePassword(currentPassword, newPassword);
        setSuccess(t("securityPage.password.success"));
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setErrors({});
    } catch (error) {
        console.error(error);

        const msg = error.response?.data?.error?.message || t("securityPage.password.genericError");

        if (msg.toLowerCase().includes("current password") || msg.toLowerCase().includes("incorrect")) {
            setErrors({ currentPassword: msg });
        } else if (msg.toLowerCase().includes("password")) {
            setErrors({ newPassword: msg });
        } else {
            setErrors({ api: msg });
        }
    } finally {
        setLoading(false);
    }
};
return (
    <div className="security-section" dir={dir}>
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="security-section-title flex items-center gap-2 text-base font-black text-slate-900 dark:text-slate-100 mb-6">
                <i className="fa-solid fa-key text-sky-500"></i>
                {t("securityPage.password.title")}
            </div>
            
            <div className="flex flex-col gap-1.5">
                <label htmlFor="current-password" className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{t("securityPage.password.current")}</label>
                <input 
                    id="current-password"
                    type="password" 
                    autoComplete="current-password"
                    placeholder={t("securityPage.password.currentPlaceholder")} 
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition-all focus:border-transparent focus:bg-white focus:ring-2 focus:ring-sky-400 dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-900"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                />
                {errors.currentPassword && ( <p className="text-xs text-red-500 font-medium">{errors.currentPassword}</p>)}
            </div>

            <div className="flex flex-col gap-1.5">
                <label htmlFor="new-password" className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{t("securityPage.password.next")}</label>
                <input 
                    id="new-password"
                    type="password" 
                    autoComplete="new-password"
                    placeholder={t("securityPage.password.nextPlaceholder")} 
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition-all focus:border-transparent focus:bg-white focus:ring-2 focus:ring-sky-400 dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-900"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                />
                {errors.newPassword && ( <p className="text-xs text-red-500 font-medium">{errors.newPassword}</p>)}
                <p className="text-[11px] text-slate-400 dark:text-slate-500">{t("securityPage.password.hint")}</p>
            </div>
            
            <div className="flex flex-col gap-1.5">
                <label htmlFor="confirm-password" className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{t("securityPage.password.confirm")}</label>
                <input 
                    id="confirm-password"
                    type="password" 
                    autoComplete="new-password"
                    placeholder={t("securityPage.password.confirmPlaceholder")} 
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition-all focus:border-transparent focus:bg-white focus:ring-2 focus:ring-sky-400 dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-900"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                />
                {errors.confirmPassword && ( <p className="text-xs text-red-500 font-medium">{errors.confirmPassword}</p>)}
            </div>
            
            {errors.api && ( <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-500/30 dark:bg-red-900/20 dark:text-red-300">{errors.api}</p>)}
            {success && ( <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-900/20 dark:text-emerald-300">{success}</p>)}
            
            <div className="pt-2">
                <button 
                    type="submit" 
                    disabled={loading} 
                    className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-6 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {loading ? t("securityPage.password.updating") : t("securityPage.password.update")}
                </button>
            </div>
        </form>
    </div>
);
};

export default PasswordCard;

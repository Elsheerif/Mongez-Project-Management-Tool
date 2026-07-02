import { useEffect } from "react";
import SecuritySkeleton from "../../components/security/SecuritySkeleton";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";

const securityPath = [
    { name: "Settings", color: "text-slate-400", ref: "/settings" },
    { name: "Security", color: "text-slate-800", ref: "/settings/security" },
];

const SecurityPage = ({ setPath }) => {
    const { isRTL } = useLocaleDirection();

    useEffect(() => {
        setPath?.(securityPath);
    }, [setPath]);

    return (
        <div className={`mx-auto max-w-6xl px-6 py-6 animate-fadeIn ${isRTL ? "text-right" : "text-left"}`}>
            <SecuritySkeleton />
        </div>
    );
};

export default SecurityPage;

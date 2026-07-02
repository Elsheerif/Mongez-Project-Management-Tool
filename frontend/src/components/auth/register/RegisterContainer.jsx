import { useState } from "react";
import AuthFooterLink from "../shared/AuthFooterLink";
import RegisterCard from "./RegisterCard";
import AccountStep from "./steps/AccountStep";
import authService from "../../../services/api/authService";
import AuthLogo from "../shared/AuthLogo";
import { useTranslation } from "react-i18next";
import { resolveRegisterError } from "../../../utils/authErrorMessage";
import {
  createInitialOnboardingDraft,
  clearOnboardingSession,
  clearPendingOnboardingDraft,
  markOnboardingSessionActive,
  persistPendingOnboardingDraft,
} from "../../../lib/onboardingStorage";

const initialAccountValues = {
  account: {
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  },
};

const RegisterContainer = () => {
  const { t } = useTranslation();

  const [values, setValues] = useState(initialAccountValues);
  const [loading, setLoading] = useState(false);
  const [accountSubmitError, setAccountSubmitError] = useState("");

  const updateSection = (section, field, value) => {
    setValues((current) => ({
      ...current,
      [section]: { ...current[section], [field]: value },
    }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    setAccountSubmitError("");

    try {
      const fullName = [values.account.firstName, values.account.lastName].filter(Boolean).join(" ").trim();
      await authService.register({
        email: values.account.email.trim(),
        password: values.account.password,
        name: fullName,
      });
      clearPendingOnboardingDraft();
      clearOnboardingSession();
      persistPendingOnboardingDraft(createInitialOnboardingDraft());
      markOnboardingSessionActive();
      window.location.href = "/onboarding";
    } catch (error) {
      const resolved = resolveRegisterError(error, t);
      setAccountSubmitError(resolved.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[520px]">
      <AuthLogo />

      <RegisterCard>
        <div className="animate-fadeIn">
          <AccountStep
            values={values.account}
            onChange={(field, value) => updateSection("account", field, value)}
            onNext={handleSubmit}
            submitError={accountSubmitError}
            loading={loading}
          />
        </div>
      </RegisterCard>

      <AuthFooterLink
        text={t("registerUi.alreadyAccount")}
        linkText={t("registerUi.logIn")}
        href="/login"
        className="mt-4"
      />
    </div>
  );
};

export default RegisterContainer;

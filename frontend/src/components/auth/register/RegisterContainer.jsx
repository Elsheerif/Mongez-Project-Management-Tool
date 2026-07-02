import { useState } from "react";
import AuthFooterLink from "../shared/AuthFooterLink";
import RegisterCard from "./RegisterCard";
import RegisterStepper from "./RegisterStepper";
import AccountStep from "./steps/AccountStep";
import InviteStep from "./steps/InviteStep";
import OrganizationStep from "./steps/OrganizationStep";
import TemplateStep from "./steps/TemplateStep";
import authService from "../../../services/api/authService";
import AuthLogo from "../shared/AuthLogo";
import { useTranslation } from "react-i18next";
import { resolveRegisterError } from "../../../utils/authErrorMessage";
import {
  clearOnboardingSession,
  clearPendingOnboardingDraft,
  markOnboardingSessionActive,
  persistPendingOnboardingDraft,
} from "../../../lib/onboardingStorage";

const initialValues = {
  account: {
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  },
  organization: {
    name: "",
    industry: "",
    size: "11-50",
    country: "EG",
  },
  template: "software-dev",
  invites: [
    { email: "", role: "Member" },
    { email: "", role: "Member" },
  ],
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RegisterContainer = () => {
  const { t } = useTranslation();
  const [step, setStep] = useState(1);

  const [values, setValues] = useState(initialValues);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [accountSubmitError, setAccountSubmitError] = useState("");
  const [direction, setDirection] = useState("forward");

  const updateSection = (section, field, value) => {
    setValues((current) => ({
      ...current,
      [section]: { ...current[section], [field]: value },
    }));
  };

  const setTemplate = (template) => {
    setValues((current) => ({ ...current, template }));
  };

  const setInvites = (invites) => {
    setValues((current) => ({ ...current, invites }));
  };

  const goToStep = (newStep) => {
    setDirection(newStep > step ? "forward" : "backward");
    setStep(newStep);
  };

  const validateInvites = (validInvites) => {
    if (validInvites.length === 0) {
      return t("registerUi.invite.validations.inviteRequired");
    }

    const normalizedEmails = validInvites.map((invite) => invite.email.trim().toLowerCase());
    const duplicateEmail = normalizedEmails.find(
      (email, index) => normalizedEmails.indexOf(email) !== index,
    );

    if (duplicateEmail) {
      return t("registerUi.invite.validations.duplicateEmail", { email: duplicateEmail });
    }

    const invalidInvite = validInvites.find((invite) => !emailPattern.test(invite.email.trim()));
    if (invalidInvite) {
      return t("registerUi.invite.validations.invalidEmail", { email: invalidInvite.email.trim() });
    }

    return "";
  };

  const handleSubmit = async ({ skipInvites = false } = {}) => {
    setLoading(true);
    setSubmitError("");
    setAccountSubmitError("");

    const validInvites = values.invites
      .map((invite) => ({
        ...invite,
        email: invite.email.trim(),
      }))
      .filter((invite) => invite.email);

    if (!skipInvites) {
      const inviteError = validateInvites(validInvites);
      if (inviteError) {
        setSubmitError(inviteError);
        setLoading(false);
        return;
      }
    }

    if (!skipInvites) {
      persistPendingOnboardingDraft({
        organization: values.organization,
        template: values.template,
        invites: validInvites,
      });
    }

    try {
      const fullName = [values.account.firstName, values.account.lastName].filter(Boolean).join(" ").trim();
      await authService.register({
        email: values.account.email.trim(),
        password: values.account.password,
        name: fullName,
      });
      if (skipInvites) {
        clearPendingOnboardingDraft();
        clearOnboardingSession();
        window.location.href = "/dashboard";
        return;
      }

      markOnboardingSessionActive();
      window.location.href = "/onboarding";
    } catch (error) {
      const resolved = resolveRegisterError(error, t);
      if (resolved.redirectStep) {
        setAccountSubmitError(resolved.message);
        goToStep(resolved.redirectStep);
        return;
      }
      setSubmitError(resolved.message);
    } finally {
      setLoading(false);
    }
  };

  const stepAnimation = direction === "forward" ? "animate-slideLeft" : "animate-slideRight";

  return (
    <div className="w-full max-w-[520px]">
      <AuthLogo />

      <RegisterStepper step={step} />

      <RegisterCard>
        <div key={step} className={stepAnimation}>
          {step === 1 && (
            <AccountStep
              values={values.account}
              onChange={(field, value) => updateSection("account", field, value)}
              onNext={() => {
                setAccountSubmitError("");
                goToStep(2);
              }}
              submitError={accountSubmitError}
            />
          )}

          {step === 2 && (
            <OrganizationStep
              values={values.organization}
              onChange={(field, value) => updateSection("organization", field, value)}
              onBack={() => goToStep(1)}
              onNext={() => goToStep(3)}
            />
          )}

          {step === 3 && (
            <TemplateStep
              selectedTemplate={values.template}
              onSelectTemplate={setTemplate}
              onBack={() => goToStep(2)}
              onNext={() => goToStep(4)}
            />
          )}

          {step === 4 && (
            <InviteStep
              invites={values.invites}
              onChange={setInvites}
              onBack={() => goToStep(3)}
              onSubmit={handleSubmit}
              onSkip={() => handleSubmit({ skipInvites: true })}
              loading={loading}
              submitError={submitError}
            />
          )}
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

import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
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
import { useOnboardingSetupMutation } from "../../../hooks/useOnboardingQueries";
import {
  clearOnboardingSession,
  clearPendingOnboardingDraft,
  persistPendingOnboardingDraft,
  readPendingOnboardingDraft,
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
  template: "project-board",
  invites: [{ email: "", role: "MEMBER" }],
};

const ORG_SIZE_API_MAP = {
  "1-10": "SMALL",
  "11-50": "MEDIUM",
  "51-200": "LARGE",
  "201-500": "ENTERPRISE",
  "500+": "CORPORATION",
};

const ORG_SIZE_UI_MAP = {
  SMALL: "1-10",
  MEDIUM: "11-50",
  LARGE: "51-200",
  ENTERPRISE: "201-500",
  CORPORATION: "500+",
};

function normalizeInvites(invites) {
  return invites
    .map((invite) => ({
      email: String(invite.email || "").trim().toLowerCase(),
      role: String(invite.role || "MEMBER").toUpperCase(),
    }))
    .filter((invite) => invite.email !== "");
}

function mapOrganizationForApi(organization) {
  return {
    name: organization.name.trim(),
    industry: organization.industry || undefined,
    size: ORG_SIZE_API_MAP[organization.size] || organization.size,
    country: organization.country,
  };
}

const RegisterContainer = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const onboardingSetupMutation = useOnboardingSetupMutation();

  const [step, setStep] = useState(1);
  const [values, setValues] = useState(() => {
    const draft = readPendingOnboardingDraft();
    if (!draft) {
      return initialValues;
    }

    return {
      ...initialValues,
      organization: {
        name: draft.orgName || "",
        industry: draft.industry || "",
        size: ORG_SIZE_UI_MAP[draft.size] || draft.size || "11-50",
        country: draft.country || "EG",
      },
      template: draft.selectedTemplate || "project-board",
      invites: draft.invites?.length ? draft.invites : initialValues.invites,
    };
  });
  const [accountSubmitError, setAccountSubmitError] = useState("");
  const [inviteSubmitError, setInviteSubmitError] = useState("");

  const loading = onboardingSetupMutation.isPending;

  useEffect(() => {
    persistPendingOnboardingDraft({
      organization: mapOrganizationForApi(values.organization),
      template: values.template,
      invites: values.invites,
    });
  }, [values.invites, values.organization, values.template]);

  const updateSection = (section, field, value) => {
    setValues((current) => ({
      ...current,
      [section]: {
        ...current[section],
        [field]: value,
      },
    }));
  };

  const validateInvites = (invites) => {
    const normalized = normalizeInvites(invites);

    if (normalized.length === 0) {
      return { valid: true, invites: [] };
    }

    const duplicateEmail = normalized.find(
      (invite, index) => normalized.findIndex((item) => item.email === invite.email) !== index,
    )?.email;

    if (duplicateEmail) {
      return {
        valid: false,
        message: t("registerUi.invite.validations.duplicateEmail", { email: duplicateEmail }),
      };
    }

    const invalidInvite = normalized.find((invite) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invite.email));
    if (invalidInvite) {
      return {
        valid: false,
        message: t("registerUi.invite.validations.invalidEmail", { email: invalidInvite.email }),
      };
    }

    return { valid: true, invites: normalized };
  };

  const handleAccountNext = () => {
    setAccountSubmitError("");
    setStep(2);
  };

  const handleLaunchWorkspace = async (invites = values.invites) => {
    const inviteValidation = validateInvites(invites);
    if (!inviteValidation.valid) {
      setInviteSubmitError(inviteValidation.message);
      return;
    }

    setInviteSubmitError("");
    setAccountSubmitError("");

    try {
      const fullName = [values.account.firstName, values.account.lastName].filter(Boolean).join(" ").trim();
      await authService.register({
        email: values.account.email.trim().toLowerCase(),
        password: values.account.password,
        name: fullName,
      });

      await onboardingSetupMutation.mutateAsync({
        organization: mapOrganizationForApi(values.organization),
        template: values.template,
        invites: inviteValidation.invites,
      });

      clearPendingOnboardingDraft();
      clearOnboardingSession();
      navigate("/onboarding", { replace: true });
    } catch (error) {
      const resolved = resolveRegisterError(error, t);
      if (resolved.redirectStep === 1) {
        setStep(1);
        setAccountSubmitError(resolved.message);
        return;
      }
      setInviteSubmitError(resolved.message);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <AccountStep
            values={values.account}
            onChange={(field, value) => updateSection("account", field, field === "email" ? value.toLowerCase() : value)}
            onNext={handleAccountNext}
            submitError={accountSubmitError}
            loading={false}
          />
        );
      case 2:
        return (
          <OrganizationStep
            values={values.organization}
            onChange={(field, value) => updateSection("organization", field, value)}
            onNext={() => setStep(3)}
            onBack={() => setStep(1)}
          />
        );
      case 3:
        return (
          <TemplateStep
            selectedTemplate={values.template}
            onSelectTemplate={(templateId) => setValues((current) => ({ ...current, template: templateId }))}
            onNext={() => setStep(4)}
            onBack={() => setStep(2)}
          />
        );
      case 4:
        return (
          <InviteStep
            invites={values.invites}
            onChange={(nextInvites) => setValues((current) => ({ ...current, invites: nextInvites }))}
            onBack={() => setStep(3)}
            onSubmit={() => handleLaunchWorkspace(values.invites)}
            onSkip={() => handleLaunchWorkspace([])}
            loading={loading}
            submitError={inviteSubmitError}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="w-full max-w-[520px]">
      <AuthLogo />

      <RegisterStepper step={step} />

      <RegisterCard>
        <div className="animate-fadeIn">{renderStep()}</div>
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

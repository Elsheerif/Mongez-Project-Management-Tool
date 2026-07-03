import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router";
import AuthFooterLink from "../shared/AuthFooterLink";
import RegisterCard from "./RegisterCard";
import RegisterStepper from "./RegisterStepper";
import AccountStep from "./steps/AccountStep";
import InviteStep from "./steps/InviteStep";
import OrganizationStep from "./steps/OrganizationStep";
import TemplateStep from "./steps/TemplateStep";
import authService from "../../../services/api/authService";
import AuthLogo from "../shared/AuthLogo";
import { resolveRegisterError } from "../../../utils/authErrorMessage";
import { useOnboardingSetupMutation } from "../../../hooks/useOnboardingQueries";
import {
  clearOnboardingSession,
  clearPendingOnboardingDraft,
  persistPendingOnboardingDraft,
  readPendingOnboardingDraft,
} from "../../../lib/onboardingStorage";
import {
  buildInvitationPath,
  clearPendingInvitationToken,
  resolveInviteRegistrationToken,
  setPendingInvitationToken,
} from "../../../lib/invitationStorage";
import { acceptInvitation, getInvitationDetails } from "../../../services/api/membersService";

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
  const [searchParams] = useSearchParams();
  const inviteToken = resolveInviteRegistrationToken(searchParams);
  const isInviteRegistration = Boolean(inviteToken);
  const onboardingSetupMutation = useOnboardingSetupMutation();

  const [step, setStep] = useState(1);
  const [values, setValues] = useState(() => {
    if (isInviteRegistration) {
      return initialValues;
    }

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
  const [inviteDetails, setInviteDetails] = useState(null);
  const [inviteDetailsError, setInviteDetailsError] = useState("");
  const [inviteDetailsLoading, setInviteDetailsLoading] = useState(isInviteRegistration);
  const [signupLoading, setSignupLoading] = useState(false);

  const loading = onboardingSetupMutation.isPending || signupLoading;

  useEffect(() => {
    if (!inviteToken) {
      return;
    }

    setPendingInvitationToken(inviteToken);
  }, [inviteToken]);

  useEffect(() => {
    if (!isInviteRegistration) {
      return undefined;
    }

    let cancelled = false;

    const loadInviteDetails = async () => {
      try {
        setInviteDetailsLoading(true);
        setInviteDetailsError("");
        const details = await getInvitationDetails(inviteToken);
        if (cancelled) {
          return;
        }

        setInviteDetails(details);
        if (details?.email) {
          setValues((current) => ({
            ...current,
            account: {
              ...current.account,
              email: String(details.email).trim().toLowerCase(),
            },
          }));
        }
      } catch (error) {
        if (!cancelled) {
          setInviteDetailsError(error.message || t("registerUi.inviteSignup.detailsFailed"));
        }
      } finally {
        if (!cancelled) {
          setInviteDetailsLoading(false);
        }
      }
    };

    void loadInviteDetails();

    return () => {
      cancelled = true;
    };
  }, [inviteToken, isInviteRegistration, t]);

  useEffect(() => {
    if (isInviteRegistration) {
      return undefined;
    }

    persistPendingOnboardingDraft({
      organization: mapOrganizationForApi(values.organization),
      template: values.template,
      invites: values.invites,
    });
  }, [isInviteRegistration, values.invites, values.organization, values.template]);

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

  const handleInviteSignup = async () => {
    setAccountSubmitError("");

    const invitedEmail = String(inviteDetails?.email || "").trim().toLowerCase();
    const accountEmail = values.account.email.trim().toLowerCase();

    if (invitedEmail && accountEmail !== invitedEmail) {
      setAccountSubmitError(t("registerUi.inviteSignup.emailMismatch", { email: invitedEmail }));
      return;
    }

    setSignupLoading(true);

    try {
      const fullName = [values.account.firstName, values.account.lastName].filter(Boolean).join(" ").trim();
      await authService.register({
        email: accountEmail,
        password: values.account.password,
        name: fullName,
      });

      clearPendingOnboardingDraft();
      clearOnboardingSession();

      try {
        await acceptInvitation(inviteToken);
        clearPendingInvitationToken();
        window.location.href = "/dashboard";
        return;
      } catch (acceptError) {
        window.location.href = buildInvitationPath(inviteToken);
        return;
      }
    } catch (error) {
      const resolved = resolveRegisterError(error, t);
      setAccountSubmitError(resolved.message);
    } finally {
      setSignupLoading(false);
    }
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
      window.location.href = "/onboarding";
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
    if (isInviteRegistration) {
      if (inviteDetailsLoading) {
        return (
          <div className="py-10 text-center text-sm text-text-secondary">
            {t("registerUi.inviteSignup.loadingDetails")}
          </div>
        );
      }

      if (inviteDetailsError) {
        return (
          <div className="space-y-4 py-4 text-center">
            <p className="text-sm text-red-500">{inviteDetailsError}</p>
            <NavLink
              to={buildInvitationPath(inviteToken)}
              className="inline-flex rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-primary hover:bg-slate-50"
            >
              {t("registerUi.inviteSignup.backToInvite")}
            </NavLink>
          </div>
        );
      }

      return (
        <AccountStep
          values={values.account}
          onChange={(field, value) => updateSection("account", field, field === "email" ? value.toLowerCase() : value)}
          onNext={handleInviteSignup}
          submitError={accountSubmitError}
          loading={loading}
          inviteMode
          inviteDetails={inviteDetails}
          lockEmail={Boolean(inviteDetails?.email)}
        />
      );
    }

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

      {!isInviteRegistration ? <RegisterStepper step={step} /> : null}

      {isInviteRegistration && inviteDetails ? (
        <div className="mb-5 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-center text-sm text-sky-900 dark:border-sky-900/40 dark:bg-sky-950/20 dark:text-sky-100">
          {t("registerUi.inviteSignup.banner", {
            workspace: inviteDetails.spaceName,
            role: t(`members.roles.${String(inviteDetails.role || "MEMBER").toUpperCase()}`, {
              defaultValue: inviteDetails.role,
            }),
          })}
        </div>
      ) : null}

      <RegisterCard>
        <div className="animate-fadeIn">{renderStep()}</div>
      </RegisterCard>

      <AuthFooterLink
        text={t("registerUi.alreadyAccount")}
        linkText={t("registerUi.logIn")}
        href={isInviteRegistration ? `/login?redirect=${encodeURIComponent(buildInvitationPath(inviteToken))}` : "/login"}
        className="mt-4"
      />
    </div>
  );
};

export default RegisterContainer;

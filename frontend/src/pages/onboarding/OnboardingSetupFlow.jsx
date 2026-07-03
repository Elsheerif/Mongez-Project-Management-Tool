import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import BrandLogo from "../../components/branding/BrandLogo";
import { useOnboardingSetupMutation, useOnboardingTemplatesQuery } from "../../hooks/useOnboardingQueries";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import {
  clearOnboardingSession,
  clearPendingOnboardingDraft,
  markPostOnboardingWalkthroughPending,
  persistPendingOnboardingDraft,
  readPendingOnboardingDraft,
} from "../../lib/onboardingStorage";
import { resolveAuthError } from "../../utils/authErrorMessage";

export default function OnboardingSetupFlow() {
  const { t } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const navigate = useNavigate();
  const onboardingSetupMutation = useOnboardingSetupMutation();
  const templatesQuery = useOnboardingTemplatesQuery();
  const initialDraft = useMemo(() => readPendingOnboardingDraft(), []);
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");

  const [orgName, setOrgName] = useState(() => initialDraft?.orgName || "");
  const [industry, setIndustry] = useState(() => initialDraft?.industry || "NGO");
  const [size, setSize] = useState(() => initialDraft?.size || "MEDIUM");
  const [country, setCountry] = useState(() => initialDraft?.country || "EG");
  const [selectedTemplate, setSelectedTemplate] = useState(() => initialDraft?.selectedTemplate || "project-board");
  const [invites, setInvites] = useState(() => initialDraft?.invites || [{ email: "", role: "MEMBER" }]);

  const industries = t("onboarding.industries", { returnObjects: true });
  const sizes = t("onboarding.sizes", { returnObjects: true });
  const fallbackTemplates = t("onboarding.templates", { returnObjects: true }).map((template) => ({
    ...template,
    icon: template.id === "project-board" ? "PB" : template.id === "ngo-operations" ? "NG" : "BL",
  }));

  const templates = templatesQuery.data?.length > 0 ? templatesQuery.data : fallbackTemplates;

  useEffect(() => {
    persistPendingOnboardingDraft({
      organization: { name: orgName, industry, size, country },
      template: selectedTemplate,
      invites,
    });
  }, [country, industry, invites, orgName, selectedTemplate, size]);

  const loading = onboardingSetupMutation.isPending;
  const trimmedOrgName = orgName.trim();
  const normalizedCountry = country.trim().toUpperCase();
  const normalizedInvites = invites
    .map((invite) => ({
      email: invite.email.trim().toLowerCase(),
      role: String(invite.role || "MEMBER").toUpperCase(),
    }))
    .filter((invite) => invite.email !== "");
  const duplicateInviteEmail = normalizedInvites.find(
    (invite, index) => normalizedInvites.findIndex((item) => item.email === invite.email) !== index,
  )?.email;

  const handleAddInvite = () => {
    setInvites((current) => [...current, { email: "", role: "MEMBER" }]);
  };

  const handleInviteChange = (index, field, value) => {
    setInvites((current) =>
      current.map((invite, currentIndex) =>
        currentIndex === index ? { ...invite, [field]: value } : invite,
      ),
    );
  };

  const handleRemoveInvite = (index) => {
    setInvites((current) => current.filter((_, currentIndex) => currentIndex !== index));
  };

  const handleNextStep = () => {
    if (step === 1 && !trimmedOrgName) {
      setError(t("onboarding.errors.orgName"));
      return;
    }

    if (step === 1 && !/^[A-Z]{2}$/.test(normalizedCountry)) {
      setError(t("onboarding.errors.country"));
      return;
    }

    if (step === 3 && duplicateInviteEmail) {
      setError(t("onboarding.errors.duplicateInvite", { email: duplicateInviteEmail }));
      return;
    }

    setError("");
    setStep((current) => current + 1);
  };

  const handlePrevStep = () => {
    setError("");
    setStep((current) => current - 1);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!trimmedOrgName) {
      setStep(1);
      setError(t("onboarding.errors.orgName"));
      return;
    }

    if (!/^[A-Z]{2}$/.test(normalizedCountry)) {
      setStep(1);
      setError(t("onboarding.errors.country"));
      return;
    }

    if (duplicateInviteEmail) {
      setStep(3);
      setError(t("onboarding.errors.duplicateInvite", { email: duplicateInviteEmail }));
      return;
    }

    const invalidInvite = normalizedInvites.find((invite) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invite.email));
    if (invalidInvite) {
      setStep(3);
      setError(t("onboarding.errors.invalidInvite", { email: invalidInvite.email }));
      return;
    }

    setError("");

    try {
      await onboardingSetupMutation.mutateAsync({
        organization: {
          name: trimmedOrgName,
          industry,
          size,
          country: normalizedCountry,
        },
        template: selectedTemplate,
        invites: normalizedInvites,
      });

      clearPendingOnboardingDraft();
      clearOnboardingSession();
      markPostOnboardingWalkthroughPending();
      navigate("/onboarding", { replace: true });
    } catch (requestError) {
      setError(resolveAuthError(requestError, t, "onboarding"));
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg-body font-sans text-text-primary" dir={isRTL ? "rtl" : "ltr"}>
      <header className={`flex h-16 items-center justify-between border-b border-border bg-white px-6 ${isRTL ? "flex-row-reverse" : ""}`}>
        <BrandLogo
          to="/dashboard"
          className={isRTL ? "flex-row-reverse" : ""}
          markWrapperClassName="flex h-8 w-8 items-center justify-center rounded-lg"
          markClassName="h-8 w-8 object-contain"
          wordmarkClassName="h-8 w-auto object-contain"
        />
        <div className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
          {t("onboarding.stepCounter", { step, total: 3 })}
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center p-6">
        <div className="relative w-full max-w-xl animate-fadeIn overflow-hidden rounded-2xl border border-border bg-white p-8 shadow-sm">
          {error ? (
            <div className="mb-6 rounded-xl border border-danger/20 bg-[#fef2f2] p-4 text-sm text-danger">
              {error}
            </div>
          ) : null}

          <div className="mb-6 rounded-xl border border-border bg-bg-body px-4 py-3 text-xs text-text-tertiary">
            {t("onboarding.draftSaved")}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {step === 1 ? (
              <div className="animate-slideLeft space-y-5">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight">{t("onboarding.createWorkspace.title")}</h2>
                  <p className={`mt-1 text-sm text-text-secondary ${isRTL ? "text-right" : "text-left"}`}>
                    {t("onboarding.createWorkspace.description")}
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-text-tertiary" htmlFor="orgName">
                      {t("onboarding.createWorkspace.organizationName")}
                    </label>
                    <input
                      id="orgName"
                      type="text"
                      required
                      placeholder={t("onboarding.createWorkspace.organizationPlaceholder")}
                      value={orgName}
                      onChange={(event) => setOrgName(event.target.value)}
                      className="w-full rounded-xl border border-border bg-transparent px-4 py-3 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-text-tertiary" htmlFor="industry">
                        {t("onboarding.createWorkspace.industry")}
                      </label>
                      <select
                        id="industry"
                        value={industry}
                        onChange={(event) => setIndustry(event.target.value)}
                        className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        {industries.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-text-tertiary" htmlFor="size">
                        {t("onboarding.createWorkspace.size")}
                      </label>
                      <select
                        id="size"
                        value={size}
                        onChange={(event) => setSize(event.target.value)}
                        className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        {sizes.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-text-tertiary" htmlFor="country">
                      {t("onboarding.createWorkspace.country")}
                    </label>
                    <input
                      id="country"
                      type="text"
                      maxLength={2}
                      placeholder={t("onboarding.createWorkspace.countryPlaceholder")}
                      value={country}
                      onChange={(event) => setCountry(event.target.value.toUpperCase())}
                      className="w-full rounded-xl border border-border bg-transparent px-4 py-3 text-sm font-semibold tracking-wide outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleNextStep}
                  className="w-full cursor-pointer rounded-xl bg-primary py-3.5 text-sm font-bold text-white transition duration-200 hover:bg-primary-dark disabled:opacity-60"
                  disabled={loading}
                >
                  {t("onboarding.buttons.continue")}
                </button>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="animate-slideLeft space-y-5">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight">{t("onboarding.chooseTemplate.title")}</h2>
                  <p className="mt-1 text-sm text-text-secondary">{t("onboarding.chooseTemplate.description")}</p>
                </div>

                {templatesQuery.isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {templates.map((template) => (
                      <button
                        key={template.id}
                        type="button"
                        onClick={() => setSelectedTemplate(template.id)}
                        className={`flex w-full cursor-pointer items-start gap-4 rounded-xl border p-4 text-start transition-all duration-150 ${
                          isRTL ? "flex-row-reverse text-right" : "text-left"
                        } ${
                          selectedTemplate === template.id
                            ? "border-primary bg-primary-light shadow-sm ring-2 ring-primary/20"
                            : "border-border hover:border-primary/40 hover:bg-bg-body"
                        }`}
                      >
                        <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg border border-border bg-white text-sm font-black tracking-[0.16em] shadow-sm">
                          {template.icon || template.name?.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="space-y-0.5">
                          <div className="text-sm font-bold">{template.title || template.name}</div>
                          <div className="text-xs leading-relaxed text-text-secondary">{template.description}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <div className={`flex gap-3 pt-4 ${isRTL ? "flex-row-reverse" : ""}`}>
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    className="flex-1 cursor-pointer rounded-xl border border-border py-3.5 text-sm font-bold transition hover:bg-bg-body"
                  >
                    {t("onboarding.buttons.back")}
                  </button>
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="flex-1 cursor-pointer rounded-xl bg-primary py-3.5 text-sm font-bold text-white transition hover:bg-primary-dark"
                  >
                    {t("onboarding.buttons.continue")}
                  </button>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="animate-slideLeft space-y-5">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight">{t("onboarding.inviteTeam.title")}</h2>
                  <p className="mt-1 text-sm text-text-secondary">{t("onboarding.inviteTeam.description")}</p>
                </div>

                <div className={`max-h-[220px] space-y-3 overflow-y-auto ${isRTL ? "pl-1" : "pr-1"}`}>
                  {invites.map((invite, index) => (
                    <div key={index} className={`flex animate-fadeIn items-center gap-2 ${isRTL ? "flex-row-reverse" : ""}`}>
                      <input
                        type="email"
                        placeholder={t("onboarding.inviteTeam.emailPlaceholder")}
                        value={invite.email}
                        onChange={(event) => handleInviteChange(index, "email", event.target.value)}
                        className={`flex-1 rounded-xl border border-border bg-transparent px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 ${isRTL ? "text-right" : "text-left"}`}
                      />
                      <select
                        value={invite.role}
                        onChange={(event) => handleInviteChange(index, "role", event.target.value)}
                        className="rounded-xl border border-border bg-white px-3 py-2.5 text-sm"
                      >
                        <option value="MEMBER">{t("onboarding.roles.MEMBER")}</option>
                        <option value="ADMIN">{t("onboarding.roles.ADMIN")}</option>
                        <option value="VIEWER">{t("onboarding.roles.VIEWER")}</option>
                      </select>
                      {invites.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveInvite(index)}
                          className="rounded-lg p-2.5 text-text-tertiary transition hover:text-danger"
                        >
                          x
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleAddInvite}
                  className={`flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-dark focus:outline-none ${isRTL ? "flex-row-reverse" : ""}`}
                >
                  <span>+</span>
                  {t("onboarding.inviteTeam.addInvite")}
                </button>

                <div className={`flex gap-3 pt-4 ${isRTL ? "flex-row-reverse" : ""}`}>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handlePrevStep}
                    className="flex-1 cursor-pointer rounded-xl border border-border py-3.5 text-sm font-bold transition hover:bg-bg-body disabled:opacity-50"
                  >
                    {t("onboarding.buttons.back")}
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 cursor-pointer rounded-xl bg-primary py-3.5 text-sm font-bold text-white transition hover:bg-primary-dark disabled:opacity-50"
                  >
                    {loading ? t("onboarding.inviteTeam.settingUp") : t("onboarding.inviteTeam.completeSetup")}
                  </button>
                </div>
              </div>
            ) : null}
          </form>
        </div>
      </main>
    </div>
  );
}

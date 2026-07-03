import { useState } from "react";
import { useNavigate } from "react-router";
import {
  FaArrowLeft,
  FaArrowRight,
  FaBullseye,
  FaChartPie,
  FaCheck,
  FaChevronRight,
  FaFileInvoice,
  FaHandSparkles,
  FaLightbulb,
  FaListCheck,
  FaMoneyBillWave,
  FaRobot,
  FaRocket,
  FaTableColumns,
  FaUsers,
} from "react-icons/fa6";
import { useTranslation } from "react-i18next";
import BrandLogo from "../../components/branding/BrandLogo";
import { useAuthSessionQuery } from "../../hooks/useAuthQueries";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import {
  completePostOnboardingWalkthrough,
  markPostOnboardingWalkthroughPending,
  shouldContinueInitialOnboarding,
} from "../../lib/onboardingStorage";
import OnboardingSetupFlow from "./OnboardingSetupFlow";
import { useSpaces } from "../../hooks/api/useSpaces";

const TOTAL_STEPS = 4;

const USE_CASE_ICONS = [FaListCheck, FaMoneyBillWave, FaChartPie, FaUsers, FaFileInvoice, FaRobot];
const USE_CASE_COLORS = [
  { icon: "text-primary", border: "border-primary", bg: "bg-primary-light" },
  { icon: "text-accent", border: "border-accent", bg: "bg-accent-light" },
  { icon: "text-success", border: "border-success", bg: "bg-[#f0fdf4]" },
  { icon: "text-[#f59e0b]", border: "border-[#f59e0b]", bg: "bg-[#fffbeb]" },
  { icon: "text-danger", border: "border-danger", bg: "bg-[#fef2f2]" },
  { icon: "text-[#8b5cf6]", border: "border-[#8b5cf6]", bg: "bg-[#f5f3ff]" },
];

function FeatureChecklistItem({ item, checked, onToggle, isRTL }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`group flex w-full items-center gap-3.5 rounded-lg border px-4 py-3.5 text-start transition-all duration-300 ${
        checked
          ? "border-success bg-[#f8fdf9]"
          : "border-border bg-white hover:border-primary hover:translate-x-1"
      } ${isRTL ? "flex-row-reverse text-right" : ""}`}
    >
      <span
        className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border-2 text-[11px] transition-all ${
          checked ? "border-success bg-success text-white" : "border-border text-transparent"
        }`}
      >
        <FaCheck />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-text-primary">{item.title}</span>
        <span className="mt-0.5 block text-xs text-text-secondary">{item.description}</span>
      </span>
      <FaChevronRight
        className={`flex-shrink-0 text-xs text-text-tertiary transition-all group-hover:text-primary ${
          isRTL ? "rotate-180 group-hover:-translate-x-1" : "group-hover:translate-x-1"
        }`}
      />
    </button>
  );
}

export default function OnboardingPage() {
  const spacesQuery = useSpaces();

  if (spacesQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-body">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          <p className="text-sm text-text-secondary">Loading workspace data...</p>
        </div>
      </div>
    );
  }

  const hasNoSpaces = !spacesQuery.data || spacesQuery.data.length === 0;

  if (shouldContinueInitialOnboarding() || hasNoSpaces) {
    return <OnboardingSetupFlow />;
  }

  return <OnboardingWalkthrough />;
}

function OnboardingWalkthrough() {
  const { t } = useTranslation();
  const { isRTL } = useLocaleDirection();
  const navigate = useNavigate();
  const authSession = useAuthSessionQuery();
  const [step, setStep] = useState(1);
  const [checkedGoals, setCheckedGoals] = useState({});
  const [selectedUseCases, setSelectedUseCases] = useState({});

  const profile = authSession.data?.profile;
  const firstName = profile?.name?.split(" ")?.[0] || profile?.firstName || t("onboardingWalkthrough.fallbackName");

  const welcomeGoals = t("onboardingWalkthrough.welcome.goals", { returnObjects: true });
  const useCases = t("onboardingWalkthrough.useCases.items", { returnObjects: true });
  const tips = t("onboardingWalkthrough.tips.items", { returnObjects: true });
  const shortcuts = t("onboardingWalkthrough.done.shortcuts", { returnObjects: true });

  const progress = (step / TOTAL_STEPS) * 100;

  const finishToDashboard = (showPostTour = true) => {
    if (showPostTour) {
      markPostOnboardingWalkthroughPending();
    } else {
      completePostOnboardingWalkthrough();
    }
    navigate("/dashboard", { replace: true });
  };

  const toggleGoal = (index) => {
    setCheckedGoals((current) => ({ ...current, [index]: !current[index] }));
  };

  const toggleUseCase = (index) => {
    setSelectedUseCases((current) => ({ ...current, [index]: !current[index] }));
  };

  return (
    <div
      className="flex min-h-screen flex-col bg-bg-body font-sans text-text-primary"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <header
        className={`mx-auto flex w-full max-w-[1100px] items-center justify-between px-6 py-6 sm:px-8 ${
          isRTL ? "flex-row-reverse" : ""
        }`}
      >
        <BrandLogo
          to="/dashboard"
          className={isRTL ? "flex-row-reverse" : ""}
          markWrapperClassName="flex h-7 w-7 items-center justify-center rounded-lg"
          markClassName="h-7 w-7 object-contain"
          wordmarkClassName="h-7 w-auto object-contain"
        />
        <button
          type="button"
          onClick={() => finishToDashboard(false)}
          className="border-0 bg-transparent text-[13px] font-medium text-text-tertiary transition-colors hover:text-text-primary"
        >
          {t("onboardingWalkthrough.skip")}
        </button>
      </header>

      <div className="mx-auto w-full max-w-[600px] px-6 sm:px-8">
        <div className="h-1 overflow-hidden rounded bg-border">
          <div
            className="h-full rounded bg-primary transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className={`mt-2 text-xs text-text-tertiary ${isRTL ? "text-left" : "text-right"}`}>
          {t("onboardingWalkthrough.stepCounter", { step, total: TOTAL_STEPS })}
        </p>
      </div>

      <main className="flex flex-1 items-center justify-center px-6 py-10 sm:px-8">
        <div className="w-full max-w-[600px] animate-fadeIn text-center">
          {step === 1 ? (
            <>
              <div className="mx-auto mb-6 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-primary-light text-[28px] text-primary">
                <FaHandSparkles />
              </div>
              <h1 className="mb-2 text-[28px] font-extrabold tracking-[-0.5px] sm:text-[32px]">
                {t("onboardingWalkthrough.welcome.title", { name: firstName })}
              </h1>
              <p className="mx-auto mb-9 max-w-[480px] text-[15px] leading-relaxed text-text-secondary">
                {t("onboardingWalkthrough.welcome.subtitle")}
              </p>
              <div className="mx-auto mb-9 flex max-w-[440px] flex-col gap-3">
                {welcomeGoals.map((goal, index) => (
                  <FeatureChecklistItem
                    key={goal.title}
                    item={goal}
                    checked={Boolean(checkedGoals[index])}
                    onToggle={() => toggleGoal(index)}
                    isRTL={isRTL}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setStep(2)}
                className={`inline-flex items-center gap-2 rounded-lg bg-primary px-8 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-px hover:bg-primary-dark hover:shadow-[0_4px_12px_rgba(0,168,232,0.3)] ${
                  isRTL ? "flex-row-reverse" : ""
                }`}
              >
                {t("onboardingWalkthrough.welcome.cta")}
                <FaArrowRight className={`text-xs ${isRTL ? "rotate-180" : ""}`} />
              </button>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <div className="mx-auto mb-6 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-accent-light text-[28px] text-accent">
                <FaBullseye />
              </div>
              <h1 className="mb-2 text-[28px] font-extrabold tracking-[-0.5px] sm:text-[32px]">
                {t("onboardingWalkthrough.useCases.title")}
              </h1>
              <p className="mx-auto mb-9 max-w-[480px] text-[15px] leading-relaxed text-text-secondary">
                {t("onboardingWalkthrough.useCases.subtitle")}
              </p>
              <div className="mx-auto mb-9 grid max-w-[500px] grid-cols-1 gap-3 sm:grid-cols-3">
                {useCases.map((item, index) => {
                  const Icon = USE_CASE_ICONS[index] || FaListCheck;
                  const colors = USE_CASE_COLORS[index] || USE_CASE_COLORS[0];
                  const selected = Boolean(selectedUseCases[index]);

                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => toggleUseCase(index)}
                      className={`rounded-xl border bg-white px-4 py-6 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${
                        selected ? `${colors.border} ${colors.bg}` : "border-border hover:border-primary"
                      }`}
                    >
                      <Icon className={`mx-auto mb-2.5 block text-2xl ${colors.icon}`} />
                      <div className="text-[13px] font-semibold text-text-primary">{item.title}</div>
                      <div className="mt-1 text-[11px] text-text-tertiary">{item.description}</div>
                    </button>
                  );
                })}
              </div>
              <div className={`flex justify-center gap-3 ${isRTL ? "flex-row-reverse" : ""}`}>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={`inline-flex items-center gap-2 rounded-lg border-[1.5px] border-border bg-transparent px-6 py-3 text-sm font-semibold text-text-secondary transition-all hover:border-text-tertiary hover:bg-white ${
                    isRTL ? "flex-row-reverse" : ""
                  }`}
                >
                  <FaArrowLeft className={`text-xs ${isRTL ? "rotate-180" : ""}`} />
                  {t("onboardingWalkthrough.back")}
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className={`inline-flex items-center gap-2 rounded-lg bg-primary px-8 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-px hover:bg-primary-dark ${
                    isRTL ? "flex-row-reverse" : ""
                  }`}
                >
                  {t("onboardingWalkthrough.continue")}
                  <FaArrowRight className={`text-xs ${isRTL ? "rotate-180" : ""}`} />
                </button>
              </div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <div className="mx-auto mb-6 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#fef3c7] text-[28px] text-[#d97706]">
                <FaLightbulb />
              </div>
              <h1 className="mb-2 text-[28px] font-extrabold tracking-[-0.5px] sm:text-[32px]">
                {t("onboardingWalkthrough.tips.title")}
              </h1>
              <p className="mx-auto mb-9 max-w-[480px] text-[15px] leading-relaxed text-text-secondary">
                {t("onboardingWalkthrough.tips.subtitle")}
              </p>
              <div className="mx-auto mb-9 flex max-w-[440px] flex-col gap-3">
                {tips.map((tip) => (
                  <div
                    key={tip.title}
                    className={`flex items-center gap-3.5 rounded-lg border border-success bg-[#f8fdf9] px-4 py-3.5 ${
                      isRTL ? "flex-row-reverse text-right" : "text-left"
                    }`}
                  >
                    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border-2 border-success bg-success text-[11px] text-white">
                      <FaCheck />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-text-primary">{tip.title}</span>
                      <span className="mt-0.5 block text-xs text-text-secondary">{tip.description}</span>
                    </span>
                  </div>
                ))}
              </div>
              <div className={`flex justify-center gap-3 ${isRTL ? "flex-row-reverse" : ""}`}>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className={`inline-flex items-center gap-2 rounded-lg border-[1.5px] border-border bg-transparent px-6 py-3 text-sm font-semibold text-text-secondary transition-all hover:border-text-tertiary hover:bg-white ${
                    isRTL ? "flex-row-reverse" : ""
                  }`}
                >
                  <FaArrowLeft className={`text-xs ${isRTL ? "rotate-180" : ""}`} />
                  {t("onboardingWalkthrough.back")}
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className={`inline-flex items-center gap-2 rounded-lg bg-primary px-8 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-px hover:bg-primary-dark ${
                    isRTL ? "flex-row-reverse" : ""
                  }`}
                >
                  {t("onboardingWalkthrough.continue")}
                  <FaArrowRight className={`text-xs ${isRTL ? "rotate-180" : ""}`} />
                </button>
              </div>
            </>
          ) : null}

          {step === 4 ? (
            <>
              <div className="mb-4 text-5xl">🎉</div>
              <h1 className="mb-2 text-[28px] font-extrabold tracking-[-0.5px] sm:text-[32px]">
                {t("onboardingWalkthrough.done.title")}
              </h1>
              <p className="mx-auto mb-8 max-w-[480px] text-[15px] leading-relaxed text-text-secondary">
                {t("onboardingWalkthrough.done.subtitle")}
              </p>
              <div className="mx-auto mb-7 grid max-w-[400px] grid-cols-1 gap-3 sm:grid-cols-2">
                {shortcuts.map((shortcut, index) => {
                  const Icon = index === 0 ? FaTableColumns : FaListCheck;
                  const iconColor = index === 0 ? "text-primary" : "text-accent";

                  return (
                    <button
                      key={shortcut.title}
                      type="button"
                      onClick={() => finishToDashboard(true)}
                      className="rounded-xl border border-border bg-white px-4 py-6 text-center transition-all duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-md"
                    >
                      <Icon className={`mx-auto mb-2.5 block text-2xl ${iconColor}`} />
                      <div className="text-[13px] font-semibold text-text-primary">{shortcut.title}</div>
                      <div className="mt-1 text-[11px] text-text-tertiary">{shortcut.description}</div>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => finishToDashboard(true)}
                className={`mx-auto inline-flex w-full max-w-[300px] items-center justify-center gap-2 rounded-lg bg-primary px-8 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-px hover:bg-primary-dark ${
                  isRTL ? "flex-row-reverse" : ""
                }`}
              >
                <FaRocket className="text-xs" />
                {t("onboardingWalkthrough.done.cta")}
              </button>
            </>
          ) : null}
        </div>
      </main>
    </div>
  );
}

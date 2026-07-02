import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";
import {
  getTelegramLinkCode,
  verifyTelegramLinkCode,
  unlinkTelegramContact,
} from "../../services/api/notificationService";
import {
  setupTelegram,
  registerTelegramWebhook,
} from "../../services/api/integrationsService";
import MongezAIIcon from "../../components/ui/MongezAIIcon";

const POLL_INTERVAL_MS = 3000;
const POLL_MAX_MS = 120000; // 2 minutes

// ── Tiny shared primitives ─────────────────────────────────────────────

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const handle = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button
      type="button"
      onClick={handle}
      title="Copy"
      className="ml-2 inline-flex items-center gap-1 rounded-lg bg-sky-500/10 px-2 py-1 text-[11px] font-bold text-sky-600 transition hover:bg-sky-500/20 dark:text-sky-400"
    >
      <i className={`fa-solid ${copied ? "fa-check" : "fa-copy"} text-[10px]`} />
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}

function StepBadge({ n, active, done }) {
  const base =
    "flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-black transition";
  if (done) return <span className={`${base} bg-emerald-500 text-white`}><i className="fa-solid fa-check text-[10px]" /></span>;
  if (active) return <span className={`${base} bg-sky-500 text-white shadow-lg shadow-sky-500/30`}>{n}</span>;
  return <span className={`${base} border-2 border-slate-300 text-slate-400 dark:border-slate-700`}>{n}</span>;
}

function CountdownBadge({ seconds }) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const urgent = seconds < 60;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${urgent ? "bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}>
      <i className="fa-regular fa-clock" />
      {mins}:{String(secs).padStart(2, "0")}
    </span>
  );
}

// ── Webhook health checker ────────────────────────────────────────────

function WebhookStep({ spaceId, onDone }) {
  const { t } = useTranslation();
  const [state, setState] = useState("idle"); // idle | loading | success | error
  const [error, setError] = useState("");

  const handleRegister = async () => {
    setState("loading");
    setError("");
    try {
      const res = await registerTelegramWebhook(spaceId);
      if (res?.ok) {
        setState("success");
        setTimeout(onDone, 1200);
      } else {
        setState("error");
        setError(res?.raw?.description || "Webhook registration failed. Check TELEGRAM_WEBHOOK_PUBLIC_URL in your .env");
      }
    } catch (err) {
      setState("error");
      setError(err?.response?.data?.message || err.message || "Webhook registration failed");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
          <i className="fa-solid fa-triangle-exclamation" />
        </div>
        <div>
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Bot webhook not registered</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Before users can link their accounts, the bot needs to receive messages from Telegram.
            This is a one-time setup by an admin.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-400">
          {error}
        </div>
      )}

      {state === "success" ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-400">
          <i className="fa-solid fa-circle-check" />
          Webhook registered! Ready to link users.
        </div>
      ) : (
        <button
          type="button"
          onClick={handleRegister}
          disabled={state === "loading"}
          className="w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-amber-500/20 transition hover:bg-amber-400 disabled:cursor-wait disabled:opacity-60"
        >
          {state === "loading" ? (
            <><i className="fa-solid fa-spinner animate-spin mr-2" />Registering webhook...</>
          ) : (
            <><i className="fa-solid fa-bolt mr-2" />Register Webhook Now</>
          )}
        </button>
      )}

      <button
        type="button"
        onClick={onDone}
        className="w-full rounded-xl py-2 text-xs font-semibold text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-300"
      >
        Skip (bot might already be configured)
      </button>
    </div>
  );
}

// ── Admin bot setup step ──────────────────────────────────────────────

function AdminSetupStep({ spaceId, onDone }) {
  const [botToken, setBotToken] = useState("");
  const [botUsername, setBotUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async (e) => {
    e.preventDefault();
    if (!botUsername.trim()) { setError("Bot username is required"); return; }
    setBusy(true);
    setError("");
    try {
      await setupTelegram(spaceId, {
        botToken: botToken.trim() || undefined,
        botUsername: botUsername.trim().replace(/^@/, ""),
        isActive: true,
      });
      onDone();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Save failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-700 dark:bg-sky-500/10 dark:border-sky-500/30 dark:text-sky-400">
        <p className="font-bold mb-1">Admin setup required</p>
        <p>Enter your Telegram bot credentials from <a href="https://t.me/BotFather" target="_blank" rel="noreferrer" className="underline">BotFather</a>. Users will link their accounts after this step.</p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="space-y-1">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Bot Username (without @)</label>
        <input
          type="text"
          placeholder="My_mongez_bot"
          value={botUsername}
          onChange={(e) => setBotUsername(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-sky-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>
      <div className="space-y-1">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Bot Token (from BotFather)</label>
        <input
          type="password"
          placeholder="123456789:ABCdef..."
          value={botToken}
          onChange={(e) => setBotToken(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-sky-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-sky-500/20 transition hover:bg-sky-400 disabled:cursor-wait disabled:opacity-60"
      >
        {busy ? <><i className="fa-solid fa-spinner animate-spin mr-2" />Saving...</> : <><i className="fa-solid fa-floppy-disk mr-2" />Save Bot Settings</>}
      </button>
    </form>
  );
}

// ── Link code step ────────────────────────────────────────────────────

function LinkStep({ spaceId, botUsername, onLinked }) {
  const [codeData, setCodeData] = useState(null); // { code, displayCode, expiresInSecs }
  const [countdown, setCountdown] = useState(0);
  const [fetchingCode, setFetchingCode] = useState(false);
  const [codeError, setCodeError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const countdownRef = useRef(null);

  const generateCode = useCallback(async () => {
    setFetchingCode(true);
    setCodeError("");
    try {
      const data = await getTelegramLinkCode(spaceId);
      setCodeData(data);
      setCountdown(data.expiresInSecs || 600);

      if (countdownRef.current) clearInterval(countdownRef.current);
      countdownRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(countdownRef.current);
            setCodeData(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      setCodeError(err?.response?.data?.message || err.message || "Could not generate code");
    } finally {
      setFetchingCode(false);
    }
  }, [spaceId]);

  useEffect(() => {
    generateCode();
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [generateCode]);

  const handleVerify = async () => {
    if (!codeData?.code) return;
    setVerifying(true);
    setVerifyError("");
    try {
      const result = await verifyTelegramLinkCode(spaceId, codeData.code);
      onLinked(result);
    } catch (err) {
      setVerifyError(err?.response?.data?.message || err.message || "Verification failed. Make sure you sent the code to the bot first.");
    } finally {
      setVerifying(false);
    }
  };

  const handle = botUsername ? `@${botUsername.replace(/^@/, "")}` : "@My_mongez_bot";
  const deepLink = botUsername
    ? `https://t.me/${botUsername.replace(/^@/, "")}?start=${codeData?.code ? `LINK-${codeData.code}` : ""}`
    : "";

  return (
    <div className="space-y-5">
      {/* Step 1 — Open bot */}
      <div className="flex items-start gap-3">
        <StepBadge n={1} active={!codeData} done={false} />
        <div className="flex-1">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Open Telegram</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Start a chat with the Mongez bot</p>
          {deepLink ? (
            <a
              href={deepLink}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-600 transition hover:bg-sky-100 dark:bg-sky-500/10 dark:border-sky-500/30 dark:text-sky-400 dark:hover:bg-sky-500/20"
            >
              <i className="fa-brands fa-telegram text-base" />
              Open {handle} in Telegram
              <i className="fa-solid fa-arrow-up-right-from-square text-[10px]" />
            </a>
          ) : (
            <p className="mt-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              Search for <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">{handle}</span> in Telegram
            </p>
          )}
        </div>
      </div>

      {/* Step 2 — Code */}
      <div className="flex items-start gap-3">
        <StepBadge n={2} active={!!codeData} done={false} />
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Send this code to the bot</p>
            {countdown > 0 && <CountdownBadge seconds={countdown} />}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Send it exactly as shown, including "LINK-"</p>

          {codeError && (
            <div className="mt-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
              {codeError}
            </div>
          )}

          {codeData ? (
            <div className="mt-2 flex items-center justify-between rounded-xl border-2 border-sky-300 bg-sky-50 px-4 py-3 dark:bg-sky-500/10 dark:border-sky-500/50">
              <code className="text-lg font-black tracking-widest text-sky-700 dark:text-sky-300 select-all">
                {codeData.displayCode}
              </code>
              <CopyButton text={codeData.displayCode} />
            </div>
          ) : (
            <div className="mt-2">
              <button
                type="button"
                onClick={generateCode}
                disabled={fetchingCode}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <i className={`fa-solid fa-arrows-rotate ${fetchingCode ? "animate-spin" : ""}`} />
                {fetchingCode ? "Generating..." : "Generate new code"}
              </button>
            </div>
          )}

          {codeData && (
            <div className="mt-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-500 dark:bg-slate-900">
              <span className="font-semibold">How to send: </span>
              In your Telegram chat with the bot, type <code className="rounded bg-slate-200 px-1 dark:bg-slate-800">/start {codeData.displayCode}</code> and send it.
            </div>
          )}
        </div>
      </div>

      {/* Step 3 — Confirm */}
      <div className="flex items-start gap-3">
        <StepBadge n={3} active={!!codeData} done={false} />
        <div className="flex-1">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Confirm the link</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">After sending the code, click below</p>

          {verifyError && (
            <div className="mt-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
              {verifyError}
            </div>
          )}

          <button
            type="button"
            onClick={handleVerify}
            disabled={!codeData || verifying}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-sky-500/25 transition hover:from-sky-400 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {verifying ? (
              <><i className="fa-solid fa-spinner animate-spin" /> Verifying...</>
            ) : (
              <><i className="fa-solid fa-check-circle" /> I've sent the code — Link my account</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Waiting/polling step ──────────────────────────────────────────────

function WaitingStep({ onConfirmed }) {
  useEffect(() => {
    onConfirmed();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-8">
      <div className="relative flex h-16 w-16 items-center justify-center">
        <div className="absolute inset-0 animate-ping rounded-full bg-sky-400/30" />
        <div className="absolute inset-2 animate-ping rounded-full bg-sky-400/20 [animation-delay:0.3s]" />
        <i className="fa-brands fa-telegram relative text-3xl text-sky-500" />
      </div>
      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">Confirming your link...</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">This usually takes just a second</p>
    </div>
  );
}

// ── Success step ──────────────────────────────────────────────────────

function SuccessStep({ contact, botUsername, onDone }) {
  const handle = botUsername ? `@${botUsername.replace(/^@/, "")}` : "";

  return (
    <div className="flex flex-col items-center gap-5 py-6 text-center">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-emerald-400/20" />
        <div className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 shadow-xl shadow-emerald-500/30">
          <i className="fa-solid fa-check text-2xl text-white" />
        </div>
      </div>

      <div>
        <h3 className="text-lg font-black text-slate-800 dark:text-slate-100">Telegram Linked! 🎉</h3>
        {contact?.username && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Connected as <span className="font-bold text-sky-600 dark:text-sky-400">{contact.username}</span></p>
        )}
      </div>

      <div className="w-full rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-left dark:bg-emerald-500/5 dark:border-emerald-500/20">
        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-2">What happens now:</p>
        <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
          <li className="flex items-center gap-2"><i className="fa-solid fa-bell text-sky-500" /> You'll receive notifications in Telegram</li>
          <li className="flex items-center gap-2"><MongezAIIcon className="text-[1em]" aria-hidden="true" /> Use <code className="rounded bg-slate-200 px-1 dark:bg-slate-800">/ai your question</code> to chat with the AI</li>
          <li className="flex items-center gap-2"><i className="fa-solid fa-list text-slate-400" /> Use <code className="rounded bg-slate-200 px-1 dark:bg-slate-800">/help</code> to see all commands</li>
        </ul>
      </div>

      {handle && (
        <a
          href={`https://t.me/${handle.replace(/^@/, "")}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-sky-50 border border-sky-200 px-4 py-2 text-xs font-bold text-sky-600 transition hover:bg-sky-100 dark:bg-sky-500/10 dark:border-sky-500/30 dark:text-sky-400"
        >
          <i className="fa-brands fa-telegram" />
          Open {handle}
        </a>
      )}

      <button
        type="button"
        onClick={onDone}
        className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-sky-500/25 transition hover:from-sky-400 hover:to-blue-500"
      >
        Done
      </button>
    </div>
  );
}

// ── Already-linked panel ──────────────────────────────────────────────

function AlreadyLinkedPanel({ contact, botUsername, spaceId, onUnlinked }) {
  const [unlinking, setUnlinking] = useState(false);
  const [error, setError] = useState("");
  const handle = botUsername ? `@${botUsername.replace(/^@/, "")}` : "";

  const handleUnlink = async () => {
    setUnlinking(true);
    setError("");
    try {
      await unlinkTelegramContact(spaceId);
      onUnlinked();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Unlink failed");
    } finally {
      setUnlinking(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:bg-emerald-500/5 dark:border-emerald-500/20">
        <div className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl bg-emerald-500 text-white shadow-md shadow-emerald-500/30">
          <i className="fa-solid fa-circle-check" />
        </div>
        <div>
          <p className="text-sm font-black text-slate-800 dark:text-slate-100">Telegram Linked</p>
          {contact?.username && (
            <p className="text-xs text-slate-500 dark:text-slate-400">Connected as <span className="font-bold text-emerald-600 dark:text-emerald-400">{contact.username}</span></p>
          )}
          {!contact?.username && contact?.chatId && (
            <p className="text-xs text-slate-500 dark:text-slate-400">Chat ID: {contact.chatId}</p>
          )}
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
        <p className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Available bot commands:</p>
        <div className="grid grid-cols-2 gap-1">
          {["/ai <question>", "/status", "/help", "/unlink"].map((cmd) => (
            <code key={cmd} className="rounded-lg bg-slate-200 px-2 py-1 text-[11px] font-mono text-slate-600 dark:bg-slate-800 dark:text-slate-400">{cmd}</code>
          ))}
        </div>
      </div>

      {handle && (
        <a
          href={`https://t.me/${handle.replace(/^@/, "")}`}
          target="_blank"
          rel="noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 py-2.5 text-xs font-bold text-sky-600 transition hover:bg-sky-100 dark:bg-sky-500/10 dark:border-sky-500/30 dark:text-sky-400"
        >
          <i className="fa-brands fa-telegram" />
          Open {handle} in Telegram
        </a>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={handleUnlink}
        disabled={unlinking}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-800 dark:hover:border-red-500/30 dark:hover:bg-red-500/5 dark:hover:text-red-400 disabled:cursor-wait"
      >
        {unlinking ? <><i className="fa-solid fa-spinner animate-spin" /> Unlinking...</> : <><i className="fa-solid fa-link-slash" /> Unlink Telegram</>}
      </button>
    </div>
  );
}

// ── Main wizard ───────────────────────────────────────────────────────

/**
 * TelegramOnboardingWizard
 *
 * Props:
 *  - spaceId: string
 *  - initialStatus: { configured, isActive, botUsername, contact } | null
 *  - onClose: () => void
 *  - onSaved: () => void  (called after successful link)
 */
export default function TelegramOnboardingWizard({ spaceId, initialStatus, onClose, onSaved }) {
  const { isRTL } = useLocaleDirection();

  // Derived initial state
  const botConfigured = !!initialStatus?.configured;
  const alreadyLinked = !!(initialStatus?.contact?.isVerified && initialStatus?.contact?.optedIn);
  const botUsername = initialStatus?.botUsername || "";

  // Wizard state machine:
  // "admin_setup" → admin sets bot token
  // "webhook"     → register webhook (shown if bot configured but no webhook yet)
  // "link"        → user generates & sends code
  // "waiting"     → verifying
  // "success"     → done
  // "linked"      → already linked panel

  const getInitialView = () => {
    if (alreadyLinked) return "linked";
    if (!botConfigured) return "admin_setup";
    return "link";
  };

  const [view, setView] = useState(getInitialView);
  const [linkedContact, setLinkedContact] = useState(null);
  const [currentBotUsername, setCurrentBotUsername] = useState(botUsername);
  const [contact, setContact] = useState(initialStatus?.contact || null);

  const handleLinked = (result) => {
    setLinkedContact(result);
    setView("success");
    onSaved?.();
  };

  const handleUnlinked = () => {
    setContact(null);
    setView("link");
    onSaved?.();
  };

  const handleAdminSetupDone = () => {
    onSaved?.();
    setView("link");
  };

  const viewTitle = {
    admin_setup: "Bot Setup",
    webhook: "Register Webhook",
    link: "Link Your Telegram",
    waiting: "Confirming...",
    success: "All Done!",
    linked: "Telegram Connected",
  }[view] || "Telegram";

  const viewIcon = {
    admin_setup: "fa-gear",
    webhook: "fa-bolt",
    link: "fa-link",
    waiting: "fa-spinner fa-spin",
    success: "fa-circle-check",
    linked: "fa-circle-check",
  }[view] || "fa-telegram";

  const iconColor = {
    success: "text-emerald-500",
    linked: "text-emerald-500",
  }[view] || "text-sky-500";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl animate-fadeIn dark:border-slate-800 dark:bg-slate-950">
        {/* Accent bar */}
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 pt-6 pb-4 dark:border-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-lg shadow-sky-500/25">
              <i className="fa-brands fa-telegram text-lg" />
            </div>
            <div>
              <h2 className="text-[15px] font-black tracking-tight text-slate-900 dark:text-slate-100">
                {viewTitle}
              </h2>
              <p className="text-[11px] text-slate-400">Mongez × Telegram</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-900 dark:hover:text-slate-200"
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[70vh] overflow-y-auto p-6 global-scrollbar">
          {view === "admin_setup" && (
            <AdminSetupStep
              spaceId={spaceId}
              onDone={handleAdminSetupDone}
            />
          )}
          {view === "webhook" && (
            <WebhookStep
              spaceId={spaceId}
              onDone={() => setView("link")}
            />
          )}
          {view === "link" && (
            <>
              {/* Register webhook nudge for admins */}
              {botConfigured && (
                <div className="mb-4 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    <i className="fa-brands fa-telegram mr-1.5 text-sky-500" />
                    Bot: <span className="font-bold text-slate-700 dark:text-slate-300">@{currentBotUsername || "configured"}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setView("webhook")}
                    className="text-[11px] font-semibold text-sky-500 hover:text-sky-400"
                  >
                    Register Webhook →
                  </button>
                </div>
              )}
              <LinkStep
                spaceId={spaceId}
                botUsername={currentBotUsername}
                onLinked={handleLinked}
              />
            </>
          )}
          {view === "waiting" && (
            <WaitingStep onConfirmed={() => setView("success")} />
          )}
          {view === "success" && (
            <SuccessStep
              contact={linkedContact}
              botUsername={currentBotUsername}
              onDone={onClose}
            />
          )}
          {view === "linked" && (
            <AlreadyLinkedPanel
              contact={contact}
              botUsername={currentBotUsername}
              spaceId={spaceId}
              onUnlinked={handleUnlinked}
            />
          )}
        </div>
      </div>
    </div>
  );
}

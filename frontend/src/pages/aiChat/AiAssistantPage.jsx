import { useEffect, useMemo, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import { useTranslation } from "react-i18next";
import { useAppContext } from "../AppContext";
import {
  useAiActionReviewMutation,
  useAiFeedbackMutation,
  useAiReportMutation,
  useAiRiskMutation,
  useAiStreamingMutation,
  useAiChatSessionsQuery,
  useCreateAiChatSessionMutation,
  useUpdateAiChatSessionMutation,
  useDeleteAiChatSessionMutation,
} from "../../hooks/useAiQueries";
import { readStorageJson, writeStorageJson } from "../../utils/browserStorage";
import { useBoardTasksQuery } from "../../hooks/useTaskListQueries";
import ErrorBoundary from "../../components/ErrorBoundary";
import { consumeAiLaunchDraft } from "../../lib/aiLauncher";
import { ChatBubble, ToastContainer } from "./AiAssistantMessageParts";
import {
  buildQuickPrompts,
  createSessionSnapshot,
  extractTraceId,
  formatApiResult,
  getUserFriendlyErrorMessage,
  makeId,
  MAX_COMPOSER_LENGTH,
  STORAGE_KEYS,
  truncateText,
  readHistorySidebarOpen,
} from "./aiAssistantUtils";
import mongezAIMark from "../../assets/MongezAILogo.svg";


function AiAssistantPage() {
  const { t, i18n } = useTranslation();
  const { setPath } = useOutletContext() || {};
  const { activeSpace, activeBoard, spaces, activeBoards, setActiveSpace, setActiveBoard, user } = useAppContext();
  const locale = i18n.language?.startsWith("ar") ? "ar-EG" : "en-US";
  const isRTL = i18n.dir(i18n.language) === "rtl";
  const formatDate = (value, options) => new Date(value).toLocaleDateString(locale, options);
  const formatTime = (value, options) => new Date(value).toLocaleTimeString(locale, options);
  const formatDateTime = (value, options) => new Date(value).toLocaleString(locale, options);
  const [initialLaunchDraft] = useState(() => consumeAiLaunchDraft());
  const welcomeMessage = useMemo(
    () => ({
      id: "welcome-message",
      role: "assistant",
      kind: "welcome",
      text: t("aiAssistant.welcome"),
    }),
    [t],
  );
  const [composer, setComposer] = useState(() => initialLaunchDraft?.prompt || "");
  const [historyOpen, setHistoryOpen] = useState(readHistorySidebarOpen);
  const [spaceDropdownOpen, setSpaceDropdownOpen] = useState(false);
  const [boardDropdownOpen, setBoardDropdownOpen] = useState(false);
  const [toneDropdownOpen, setToneDropdownOpen] = useState(false);
  const [taskDropdownOpen, setTaskDropdownOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  
  const userContextKey = user?.id ? `mongez.ai.${user.id}.context` : STORAGE_KEYS.context;
  const userSessionsKey = user?.id ? `mongez.ai.${user.id}.sessions` : STORAGE_KEYS.sessions;

  const [contextValues, setContextValues] = useState(() => {
    const stored = readStorageJson(userContextKey, {});
    return {
      spaceId: stored.spaceId || "",
      boardId: stored.boardId || "",
      taskId: stored.taskId || "",
      commentTone: stored.commentTone || "professional",
    };
  });
  const [relativeNow, setRelativeNow] = useState(() => Date.now());
  const chatSessionsQuery = useAiChatSessionsQuery();
  const createSessionMutation = useCreateAiChatSessionMutation();
  const updateSessionMutation = useUpdateAiChatSessionMutation();
  const deleteSessionMutation = useDeleteAiChatSessionMutation();

  const recentSessions = chatSessionsQuery.data || [];
  const [currentSessionId, setCurrentSessionId] = useState(() => makeId("session"));
  const [messages, setMessages] = useState(() => [welcomeMessage]);
  const [pageError, setPageError] = useState("");
  const [activeActionKey, setActiveActionKey] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [reviewingActionId, setReviewingActionId] = useState("");
  const [messageFeedback, setMessageFeedback] = useState({});
  const textareaRef = useRef(null);
  const messagesEndRef = useRef(null);
  const chatAbortRef = useRef(null);
  const toastTimeoutsRef = useRef(new Map());
  const suggestionChips = useMemo(() => t("aiAssistant.suggestionChips", { returnObjects: true }), [t]);
  const effectiveContextValues = useMemo(() => {
    const isSpaceValid = contextValues.spaceId && spaces.some((s) => s.id === contextValues.spaceId);
    const spaceId = isSpaceValid ? contextValues.spaceId : activeSpace?.id || spaces[0]?.id || "";
    const boardId = contextValues.boardId || activeBoard?.id || "";
    return {
      ...contextValues,
      spaceId,
      boardId,
    };
  }, [activeBoard?.id, activeSpace?.id, contextValues, spaces]);

  const showToast = (message, type = "success") => {
    const id = makeId("toast");
    setToasts((current) => [...current, { id, message, type }]);
    const timeoutId = window.setTimeout(() => {
      setToasts((current) => current.filter((t) => t.id !== id));
      toastTimeoutsRef.current.delete(id);
    }, 4500);
    toastTimeoutsRef.current.set(id, timeoutId);
  };

  const handleToastClose = (id) => {
    const timeoutId = toastTimeoutsRef.current.get(id);
    if (timeoutId) {
      window.clearTimeout(timeoutId);
      toastTimeoutsRef.current.delete(id);
    }
    setToasts((current) => current.filter((t) => t.id !== id));
  };

  const tasksQuery = useBoardTasksQuery(effectiveContextValues.boardId);
  const boardTasks = tasksQuery.data || [];

  const chatContext = useMemo(
    () => ({
      spaceId: effectiveContextValues.spaceId || undefined,
      boardId: effectiveContextValues.boardId || undefined,
      taskId: effectiveContextValues.taskId || undefined,
    }),
    [effectiveContextValues.boardId, effectiveContextValues.spaceId, effectiveContextValues.taskId],
  );

  const quickPromptItems = useMemo(() => buildQuickPrompts(t), [t]);

  const streamingChatMutation = useAiStreamingMutation();
  const riskMutation = useAiRiskMutation();
  const reportMutation = useAiReportMutation();
  const feedbackMutation = useAiFeedbackMutation();
  const reviewActionMutation = useAiActionReviewMutation(effectiveContextValues.spaceId.trim());

  useEffect(() => {
    setPath?.([
      { name: activeSpace?.name || t("common.workspace"), color: "text-slate-400", ref: "/dashboard" },
      { name: t("aiAssistant.labels.title"), color: "text-slate-800", ref: "" },
    ]);
  }, [setPath, activeSpace?.name, t]);

  useEffect(() => {
    writeStorageJson(userContextKey, effectiveContextValues);
  }, [effectiveContextValues, userContextKey]);

  useEffect(() => {
    writeStorageJson(STORAGE_KEYS.historyOpen, { open: historyOpen });
  }, [historyOpen]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
  }, [composer]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setRelativeNow(Date.now());
    }, 60000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    const toastTimeouts = toastTimeoutsRef.current;

    return () => {
      chatAbortRef.current?.abort();
      toastTimeouts.forEach((timeoutId) => {
        window.clearTimeout(timeoutId);
      });
      toastTimeouts.clear();
    };
  }, []);

  const persistCurrentSession = (nextMessages) => {
    const realMessages = nextMessages.filter((message) => message.kind !== "welcome");
    if (realMessages.length === 0) return;

    const exists = recentSessions.some((session) => session.id === currentSessionId);
    if (exists) {
      updateSessionMutation.mutate({
        id: currentSessionId,
        messages: nextMessages,
        context: effectiveContextValues,
      });
    } else {
      const firstUserMessage = nextMessages.find((message) => message.role === "user" && message.kind === "text");
      const title = truncateText(firstUserMessage?.text || t("aiAssistant.untitledConversation"));
      createSessionMutation.mutate({
        id: currentSessionId,
        title,
        messages: nextMessages,
        context: effectiveContextValues,
      });
    }
  };

  const setContextValue = (field, value) => {
    setContextValues((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const appendAssistantResult = (label, text, options = {}) => {
    const assistantMessage = {
      id: makeId("assistant"),
      role: "assistant",
      kind: "text",
      text,
      label,
      icon: options.icon,
      error: options.error || "",
      traceId: options.traceId || "",
    };

    setMessages((currentMessages) => {
      const nextMessages = [...currentMessages, assistantMessage];
      persistCurrentSession(nextMessages);
      return nextMessages;
    });
  };

  const runChat = async (prompt) => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || isStreaming) return;

    if (trimmedPrompt.length > MAX_COMPOSER_LENGTH) {
      setPageError(t("aiAssistant.errors.messageLimit", { count: MAX_COMPOSER_LENGTH }));
      return;
    }

    // Validate workspace selection before calling AI
    if (!chatContext.spaceId || chatContext.spaceId.trim() === "") {
      showToast(t("aiAssistant.errors.selectWorkspace"), "error");
      return;
    }

    const userMessage = {
      id: makeId("user"),
      role: "user",
      kind: "text",
      text: trimmedPrompt,
    };
    const assistantMessageId = makeId("assistant");
    const assistantPlaceholder = {
      id: assistantMessageId,
      role: "assistant",
      kind: "text",
      text: "",
      label: t("aiAssistant.labels.chat.intelligenceResponse"),
      icon: "fa-sparkles",
      loading: true,
      status: t("aiAssistant.labels.thinking"),
      error: "",
      traceId: "",
    };

    const baseMessages = messages.filter(m => m.id !== "welcome-message");
    setMessages([...baseMessages, userMessage, assistantPlaceholder]);
    setPageError("");
    setIsStreaming(true);
    setComposer("");

    const abortController = new AbortController();
    chatAbortRef.current = abortController;

    try {
      const { text, traceId, citations, confidence, warnings, actions, summary, insights, risks } = await streamingChatMutation.mutateAsync({
        message: trimmedPrompt,
        spaceId: chatContext.spaceId,
        boardId: chatContext.boardId,
        taskId: chatContext.taskId,
        commentTone: contextValues.commentTone,
        context: [],
        signal: abortController.signal,
        onToken: (deltaText) => {
          setMessages((currentMessages) =>
            currentMessages.map((message) =>
              message.id === assistantMessageId
                ? {
                    ...message,
                    text: `${message.text}${deltaText}`,
                  }
                : message,
            ),
          );
        },
        onStatus: (statusInfo) => {
          setMessages((currentMessages) =>
            currentMessages.map((message) => {
              if (message.id !== assistantMessageId) return message;
              
              const info = typeof statusInfo === "string" ? { status: statusInfo } : statusInfo;
              const statusText = info.status || info.message || t("aiAssistant.labels.processing");
              const steps = message.thinkingSteps || [];

              let nextSteps = [...steps];
              if (info.event === "tool_complete" || info.event === "reflection") {
                nextSteps = steps.map((s) =>
                  s.active
                    ? {
                        ...s,
                        active: false,
                        status:
                          s.status.startsWith("✓") || s.status.startsWith("✗")
                            ? s.status
                            : `✓ ${t("aiAssistant.labels.thinkingStepCompleted", { status: s.status.replace("...", "") })}`,
                      }
                    : s,
                );
                nextSteps.push({ event: info.event, status: statusText, active: false });
              } else {
                const exists = steps.some((s) => s.status === statusText);
                if (!exists) {
                  nextSteps = steps.map((s) =>
                    s.active
                      ? {
                          ...s,
                          active: false,
                          status:
                            s.status.startsWith("✓") || s.status.startsWith("✗")
                              ? s.status
                              : `✓ ${t("aiAssistant.labels.thinkingStepResolved", { status: s.status.replace("...", "") })}`,
                        }
                      : s,
                  );
                  nextSteps.push({ event: info.event || "thinking", status: statusText, active: true });
                }
              }
              
              return {
                ...message,
                status: statusText,
                thinkingSteps: nextSteps
              };
            }),
          );
        },
      });

      setMessages((currentMessages) => {
        const finalizedMessages = currentMessages.map((message) =>
          message.id === assistantMessageId
            ? {
                ...message,
                text: message.text || text || t("aiAssistant.labels.completed"),
                loading: false,
                traceId: message.traceId || traceId || "",
                citations: citations || [],
                confidence: confidence !== undefined ? confidence : { score: 1.0, level: "High", reason: "Direct lookup" },
                warnings: warnings || [],
                actions: actions || [],
                summary: summary || "",
                insights: insights || [],
                risks: risks || [],
              }
            : message,
        );
        persistCurrentSession(finalizedMessages);
        return finalizedMessages;
      });
    } catch (error) {
      if (abortController.signal.aborted) {
        setMessages((currentMessages) => {
          const abortedMessages = currentMessages.map((message) =>
            message.id === assistantMessageId
              ? { ...message, loading: false, error: t("aiAssistant.errors.stopped") }
              : message,
          );
          persistCurrentSession(abortedMessages);
          return abortedMessages;
        });
      } else {
        const errorMessage = getUserFriendlyErrorMessage(error, t);
        setPageError(errorMessage);
        setMessages((currentMessages) => {
          const failedMessages = currentMessages.map((message) =>
            message.id === assistantMessageId
              ? { ...message, loading: false, error: errorMessage }
              : message,
          );
          persistCurrentSession(failedMessages);
          return failedMessages;
        });
      }
    } finally {
      chatAbortRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleSubmit = () => {
    if (!composer.trim() || isStreaming) return;
    void runChat(composer);
  };

  const handleRetry = (errorMsgId) => {
    const index = messages.findIndex((m) => m.id === errorMsgId);
    if (index === -1) return;
    const lastUserMsg = [...messages.slice(0, index)].reverse().find((m) => m.role === "user");
    if (!lastUserMsg) return;
    setMessages((current) => current.filter((m) => m.id !== errorMsgId && m.id !== lastUserMsg.id));
    void runChat(lastUserMsg.text);
  };

  const triggerDirectScan = async (actionKey) => {
    setActiveActionKey(actionKey);
    setPageError("");

    try {
      if (actionKey === "board_risk") {
        const payload = await riskMutation.mutateAsync({
          spaceId: effectiveContextValues.spaceId.trim(),
          boardId: effectiveContextValues.boardId.trim() || undefined,
        });
        appendAssistantResult(t("aiAssistant.scans.riskLabel"), formatApiResult(payload), {
          icon: "fa-chalkboard",
          traceId: extractTraceId(payload),
        });
      }
      if (actionKey === "report") {
        const payload = await reportMutation.mutateAsync({
          spaceId: effectiveContextValues.spaceId.trim(),
          boardId: effectiveContextValues.boardId.trim() || undefined,
          reportType: "weekly",
        });
        appendAssistantResult(t("aiAssistant.scans.reportLabel"), formatApiResult(payload), {
          icon: "fa-file-lines",
          traceId: extractTraceId(payload),
        });
      }
    } catch (error) {
      setPageError(getUserFriendlyErrorMessage(error, t));
    } finally {
      setActiveActionKey("");
    }
  };

  const handleMessageFeedback = async (traceId, rating) => {
    setMessageFeedback((current) => ({
      ...current,
      [traceId]: { ...current[traceId], submitting: true },
    }));

    try {
      await feedbackMutation.mutateAsync({ traceId, rating });
      setMessageFeedback((current) => ({
        ...current,
        [traceId]: { rating, submitting: false },
      }));
      showToast(t("aiAssistant.toasts.feedbackSubmitted"), "success");
    } catch (error) {
      setPageError(getUserFriendlyErrorMessage(error, t));
      setMessageFeedback((current) => ({
        ...current,
        [traceId]: { ...current[traceId], submitting: false },
      }));
    }
  };

  const reviewFeedAction = async (actionId, decision) => {
    setReviewingActionId(actionId);
    setPageError("");

    try {
      await reviewActionMutation.mutateAsync({ actionId, decision });
      showToast(
        t(decision === "approve" ? "aiAssistant.toasts.actionReviewedApproved" : "aiAssistant.toasts.actionReviewedRejected"),
        "success",
      );
    } catch (error) {
      setPageError(getUserFriendlyErrorMessage(error, t));
    } finally {
      setReviewingActionId("");
    }
  };

  const handleNewChat = () => {
    if (chatAbortRef.current) {
      chatAbortRef.current.abort();
    }
    setCurrentSessionId(makeId("session"));
    setMessages([welcomeMessage]);
    setComposer("");
    setPageError("");
    showToast(t("aiAssistant.toasts.newSession"), "info");
  };

  const loadSession = (sessionId) => {
    const session = recentSessions.find((item) => item.id === sessionId);
    if (!session) return;
    setCurrentSessionId(session.id);
    setMessages(session.messages);
    setContextValues(session.context || effectiveContextValues);
  };

  const filteredMessages = messages.filter((m) => m.kind !== "welcome");

  // Relative timestamp helper
  const relativeTime = (iso) => {
    const diff = relativeNow - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 1) return t("taskDetails.defaults.justNow");
    const relativeFormatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    if (mins < 60) return relativeFormatter.format(-mins, "minute");
    if (hours < 24) return relativeFormatter.format(-hours, "hour");
    if (days < 7) return relativeFormatter.format(-days, "day");
    return new Date(iso).toLocaleDateString(locale);
  };

  return (
    <div
      className={`ai-chat-page page-motion-ai relative flex h-full w-full flex-1 overflow-hidden font-sans ${isRTL ? "flex-row-reverse" : ""}`}
      dir={isRTL ? "rtl" : "ltr"}
    >
      <aside
        className={`ai-chat-sidebar ${historyOpen ? "ai-chat-sidebar--open" : "ai-chat-sidebar--closed"} ${isRTL ? "border-l" : "border-r"}`}
        aria-hidden={!historyOpen}
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-slate-200 px-3 py-3 dark:border-slate-800">
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex min-h-10 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <i className="fa-solid fa-plus text-[10px]" />
            {t("aiAssistant.labels.chat.newChat")}
          </button>
          <button
            type="button"
            onClick={() => setHistoryOpen(false)}
            className="ai-chat-icon-btn"
            aria-label={t("aiAssistant.labels.history.hide")}
          >
            <i className={`fa-solid ${isRTL ? "fa-angles-right" : "fa-angles-left"} text-sm`} />
          </button>
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto px-2 py-3 global-scrollbar">
          {recentSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
              <div className="mb-3 h-10 w-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center">
                <i className="fa-solid fa-comments text-indigo-400 text-sm" />
              </div>
              <p className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 leading-relaxed">{t("aiAssistant.labels.noConversationsYet")}</p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">{t("aiAssistant.labels.startChatHistory")}</p>
            </div>
          ) : (
            recentSessions.map((session) => (
              <button
                key={session.id}
                type="button"
                onClick={() => loadSession(session.id)}
                className={`ai-session-card w-full rounded-xl px-3 py-2.5 transition ${isRTL ? "text-right" : "text-left"} ${
                  currentSessionId === session.id
                    ? "active bg-slate-200/70 dark:bg-slate-800"
                    : "hover:bg-slate-100 dark:hover:bg-slate-800/70"
                }`}
              >
                <div className="text-[12px] font-semibold truncate w-full leading-normal">{session.title}</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">{relativeTime(session.createdAt)}</div>
              </button>
            ))
          )}
        </div>
      </aside>

      <main className="ai-chat-main flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="ai-chat-topbar flex shrink-0 items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setHistoryOpen((open) => !open)}
              className="ai-chat-icon-btn"
              aria-label={historyOpen ? t("aiAssistant.labels.history.hide") : t("aiAssistant.labels.history.show")}
              aria-pressed={historyOpen}
            >
              <i className={`fa-solid ${historyOpen ? (isRTL ? "fa-angles-right" : "fa-angles-left") : "fa-clock-rotate-left"} text-sm`} />
            </button>
            <img src={mongezAIMark} alt="" className="h-10 w-10 shrink-0" />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{t("aiAssistant.labels.title")}</h1>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {spaces.find((s) => s.id === effectiveContextValues.spaceId)?.name || t("aiAssistant.labels.currentWorkspace")}
                {effectiveContextValues.boardId ? ` · ${activeBoards.find((b) => b.id === effectiveContextValues.boardId)?.name || t("aiAssistant.labels.currentBoard")}` : ""}
              </p>
            </div>
          </div>
          <button type="button" onClick={handleNewChat} className="ai-chat-icon-btn" title={t("aiAssistant.labels.chat.newChatSession")}>
            <i className="fa-regular fa-pen-to-square text-sm" />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* CHAT TAB: Conversational intelligence console */}
          <div className="ai-chat-thread relative flex flex-1 flex-col overflow-hidden">
              {pageError && (
                <div className="mx-5 mt-4 mb-2 rounded-2xl border border-rose-100 bg-rose-50 dark:border-rose-900/20 dark:bg-rose-950/10 px-4 py-3 text-[12px] leading-relaxed text-rose-700 dark:text-rose-400 flex items-center justify-between">
                  <span className="flex items-center gap-2"><i className="fa-solid fa-circle-exclamation" />{pageError}</span>
                  <button onClick={() => setPageError("")} className={`text-rose-400 hover:text-rose-600 ${isRTL ? "mr-3" : "ml-3"}`}><i className="fa-solid fa-xmark" /></button>
                </div>
              )}
              <div className="flex-1 overflow-y-auto px-4 pb-44 pt-8 global-scrollbar">
                {filteredMessages.length === 0 ? (
                  <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center px-2 pb-24 text-center">
                    <img src={mongezAIMark} alt="" className="mb-5 h-12 w-12" />
                    <h2 className="ai-chat-empty-title">{t("aiAssistant.labels.chat.emptyTitle")}</h2>
                    <p className="mb-8 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
                      {t("aiAssistant.labels.chat.emptyDescription")}
                    </p>
                    <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                      {quickPromptItems.slice(0, 4).map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => void runChat(item.prompt)}
                          className={`ai-chat-starter ${isRTL ? "text-right" : "text-left"}`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
                    {filteredMessages.map((message) => {
                      const isUser = message.role === "user";
                      return (
                        <div
                          key={message.id}
                          className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}
                        >
                          <div className={isUser ? "max-w-[85%] rounded-[22px] bg-slate-100 px-4 py-3 text-sm leading-relaxed text-slate-900 dark:bg-slate-800 dark:text-slate-100" : "w-full max-w-none"}>
                            {isUser ? (
                              <p className="whitespace-pre-wrap">{message.text}</p>
                            ) : (
                              <ChatBubble
                                message={message}
                                feedbackState={message.traceId ? messageFeedback[message.traceId] : null}
                                onFeedback={(traceId, rating) => void handleMessageFeedback(traceId, rating)}
                                onRetry={handleRetry}
                                onActionDecision={reviewFeedAction}
                                reviewingActionId={reviewingActionId}
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              <div className="ai-chat-composer-wrap">
                <div className="ai-chat-thread mx-auto w-full max-w-3xl">
                  {filteredMessages.length === 0 && (
                    <div className="pointer-events-auto mb-3 flex flex-wrap justify-center gap-2">
                      {suggestionChips.map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => void runChat(chip.prompt)}
                          className="ai-chat-context-chip"
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="ai-chat-composer">
                    <div className="flex items-end gap-2">
                      <textarea
                        ref={textareaRef}
                        rows={1}
                        value={composer}
                        onChange={(e) => {
                          setComposer(e.target.value.slice(0, MAX_COMPOSER_LENGTH));
                          setPageError("");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSubmit();
                          }
                        }}
                        placeholder={t("aiAssistant.labels.chat.composerPlaceholder")}
                        className={isRTL ? "text-right" : "text-left"}
                      />

                      {isStreaming ? (
                        <button
                          type="button"
                          onClick={() => chatAbortRef.current?.abort()}
                          className="ai-chat-send-btn bg-rose-500 hover:bg-rose-600 dark:bg-rose-500 dark:text-white"
                          aria-label={t("aiAssistant.labels.chat.stopStreaming")}
                        >
                          <i className="fa-solid fa-stop text-[11px]" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSubmit}
                          disabled={!composer.trim()}
                          className="ai-chat-send-btn"
                          aria-label={t("aiAssistant.labels.chat.sendMessage")}
                        >
                          <i className="fa-solid fa-arrow-up text-[11px]" />
                        </button>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      {/* Space Select Dropdown */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setSpaceDropdownOpen(!spaceDropdownOpen)}
                          className="ai-chat-context-chip"
                        >
                          <i className="fa-solid fa-folder text-indigo-500 text-[10px]" />
                          {spaces.find(s => s.id === effectiveContextValues.spaceId)?.name || t("aiAssistant.labels.currentWorkspace")}
                          <i className={`fa-solid fa-chevron-down text-[8px] opacity-50 ${isRTL ? "mr-0.5" : "ml-0.5"}`} />
                        </button>
                        {spaceDropdownOpen && (
                          <>
                            <div className="fixed inset-0 z-30" onClick={() => setSpaceDropdownOpen(false)} />
                            <div className={`absolute bottom-full mb-2.5 z-40 max-h-60 w-52 overflow-y-auto rounded-2xl border border-slate-150 bg-white p-1.5 shadow-xl animate-slideUp dark:border-slate-808 dark:bg-slate-900 ${isRTL ? "right-0" : "left-0"}`}>
                              {spaces.map((s) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => {
                                    setContextValue("spaceId", s.id);
                                    setContextValue("boardId", "");
                                    setContextValue("taskId", "");
                                    setActiveSpace(s.id);
                                    setSpaceDropdownOpen(false);
                                  }}
                                  className={`w-full rounded-xl px-3.5 py-2.5 text-[11.5px] font-bold transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${isRTL ? "text-right" : "text-left"} ${
                                    effectiveContextValues.spaceId === s.id
                                      ? "text-indigo-650 dark:text-indigo-400 bg-indigo-50/40 dark:bg-indigo-955/20"
                                      : "text-slate-700 dark:text-slate-300"
                                  }`}
                                >
                                  {s.name}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Board Select Dropdown */}
                      <div className="relative">
                        <button
                          type="button"
                          disabled={!effectiveContextValues.spaceId}
                          onClick={() => setBoardDropdownOpen(!boardDropdownOpen)}
                          className="ai-chat-context-chip disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <i className="fa-solid fa-columns text-emerald-500 text-[10px]" />
                          {activeBoards.find(b => b.id === effectiveContextValues.boardId)?.name || t("aiAssistant.labels.currentBoard")}
                          <i className={`fa-solid fa-chevron-down text-[8px] opacity-50 ${isRTL ? "mr-0.5" : "ml-0.5"}`} />
                        </button>
                        {boardDropdownOpen && (
                          <>
                            <div className="fixed inset-0 z-30" onClick={() => setBoardDropdownOpen(false)} />
                            <div className={`absolute bottom-full mb-2.5 z-40 max-h-60 w-52 overflow-y-auto rounded-2xl border border-slate-150 bg-white p-1.5 shadow-xl animate-slideUp dark:border-slate-808 dark:bg-slate-900 ${isRTL ? "right-0" : "left-0"}`}>
                              {activeBoards.length === 0 ? (
                                <div className="px-3.5 py-2.5 text-[11.5px] text-slate-400 font-semibold">{t("aiAssistant.labels.noBoardsFound")}</div>
                              ) : (
                                activeBoards.map((b) => (
                                  <button
                                    key={b.id}
                                    type="button"
                                    onClick={() => {
                                      setContextValue("boardId", b.id);
                                      setContextValue("taskId", "");
                                      setActiveBoard(b.id);
                                      setBoardDropdownOpen(false);
                                    }}
                                    className={`w-full rounded-xl px-3.5 py-2.5 text-[11.5px] font-bold transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${isRTL ? "text-right" : "text-left"} ${
                                      effectiveContextValues.boardId === b.id
                                        ? "text-indigo-650 dark:text-indigo-400 bg-indigo-50/40 dark:bg-indigo-955/20"
                                        : "text-slate-700 dark:text-slate-300"
                                    }`}
                                  >
                                    {b.name}
                                  </button>
                                ))
                              )}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Task Select Dropdown */}
                      <div className="relative">
                        <button
                          type="button"
                          disabled={!effectiveContextValues.boardId || tasksQuery.isLoading}
                          onClick={() => setTaskDropdownOpen(!taskDropdownOpen)}
                          className="ai-chat-context-chip disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <i className="fa-solid fa-list-check text-sky-500 text-[10px]" />
                          {boardTasks.find(t => t.id === effectiveContextValues.taskId)?.title || t("aiAssistant.labels.focusTask")}
                          <i className={`fa-solid fa-chevron-down text-[8px] opacity-50 ${isRTL ? "mr-0.5" : "ml-0.5"}`} />
                        </button>
                        {taskDropdownOpen && (
                          <>
                            <div className="fixed inset-0 z-30" onClick={() => setTaskDropdownOpen(false)} />
                            <div className={`absolute bottom-full mb-2.5 z-40 max-h-60 w-64 overflow-y-auto rounded-2xl border border-slate-150 bg-white p-1.5 shadow-xl animate-slideUp dark:border-slate-808 dark:bg-slate-900 ${isRTL ? "right-0" : "left-0"}`}>
                              {boardTasks.length === 0 ? (
                                <div className="px-3.5 py-2.5 text-[11.5px] text-slate-400 font-semibold">{t("aiAssistant.labels.noTasksFound")}</div>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setContextValue("taskId", "");
                                      setTaskDropdownOpen(false);
                                    }}
                                    className={`w-full rounded-xl px-3.5 py-2 text-[11.5px] font-bold text-rose-505 hover:bg-slate-50 dark:hover:bg-slate-800 ${isRTL ? "text-right" : "text-left"}`}
                                  >
                                    {t("aiAssistant.labels.clearTaskFocus")}
                                  </button>
                                  {boardTasks.map((t) => (
                                    <button
                                      key={t.id}
                                      type="button"
                                      onClick={() => {
                                        setContextValue("taskId", t.id);
                                        setTaskDropdownOpen(false);
                                      }}
                                      className={`w-full rounded-xl px-3.5 py-2.5 text-[11.5px] font-bold transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 truncate ${isRTL ? "text-right" : "text-left"} ${
                                        effectiveContextValues.taskId === t.id
                                          ? "text-indigo-650 dark:text-indigo-400 bg-indigo-50/40 dark:bg-indigo-955/20"
                                          : "text-slate-700 dark:text-slate-300"
                                      }`}
                                    >
                                      {t.title || t.name}
                                    </button>
                                  ))}
                                </>
                              )}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Tone Select Dropdown */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setToneDropdownOpen(!toneDropdownOpen)}
                          className="ai-chat-context-chip"
                        >
                          <i className="fa-solid fa-signature text-violet-500 text-[10px]" />
                          {t(`aiAssistant.labels.tones.${contextValues.commentTone}`)}
                          <i className={`fa-solid fa-chevron-down text-[8px] opacity-50 ${isRTL ? "mr-0.5" : "ml-0.5"}`} />
                        </button>
                        {toneDropdownOpen && (
                          <>
                            <div className="fixed inset-0 z-30" onClick={() => setToneDropdownOpen(false)} />
                            <div className={`absolute bottom-full mb-2.5 z-40 w-36 rounded-2xl border border-slate-150 bg-white p-1.5 shadow-xl animate-slideUp dark:border-slate-808 dark:bg-slate-900 ${isRTL ? "right-0" : "left-0"}`}>
                              {["professional", "friendly", "concise", "urgent"].map((tone) => (
                                <button
                                  key={tone}
                                  type="button"
                                  onClick={() => {
                                    setContextValue("commentTone", tone);
                                    setToneDropdownOpen(false);
                                  }}
                                  className={`w-full rounded-xl px-3.5 py-2 text-[11.5px] font-bold transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${isRTL ? "text-right" : "text-left"} ${
                                    contextValues.commentTone === tone
                                      ? "text-indigo-650 dark:text-indigo-400 bg-indigo-50/40 dark:bg-indigo-955/20"
                                      : "text-slate-700 dark:text-slate-300"
                                  }`}
                                >
                                  {t(`aiAssistant.labels.tones.${tone}`)}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Action buttons (Clear / Report) */}
                      <div className={`${isRTL ? "mr-auto border-r pr-2" : "ml-auto border-l pl-2"} flex gap-1 border-slate-100/80 dark:border-slate-800/60`}>
                        <button
                          type="button"
                          onClick={handleNewChat}
                          className="inline-flex items-center gap-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1 text-[10.5px] font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 cursor-pointer transition-colors"
                          title={t("aiAssistant.labels.chat.newChatSession")}
                        >
                          <i className="fa-solid fa-rotate text-[9px]" />
                          {t("aiAssistant.labels.chat.newChat")}
                        </button>
                        <button
                          type="button"
                          onClick={() => void triggerDirectScan("report")}
                          disabled={Boolean(activeActionKey) || isStreaming}
                          className="inline-flex items-center gap-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-slate-800 px-2.5 py-1 text-[10.5px] font-semibold text-indigo-500 hover:text-indigo-600 disabled:opacity-40 cursor-pointer transition-colors"
                          title={t("aiAssistant.labels.chat.generateStatusReport")}
                        >
                          <i className="fa-solid fa-file-invoice text-[9px]" />
                          {t("aiAssistant.labels.chat.report")}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
          </div>
        </div>
      </main>
      <ToastContainer toasts={toasts} onClose={handleToastClose} />
    </div>
  );
}

function AiAssistantPageWithErrorBoundary(props) {
  const { t } = useTranslation();
  const { user } = useAppContext() || {};
  return (
    <ErrorBoundary fallbackMessage={t("aiAssistant.labels.errorBoundary")}>
      <AiAssistantPage key={user?.id || "anonymous"} {...props} />
    </ErrorBoundary>
  );
}

export default AiAssistantPageWithErrorBoundary;


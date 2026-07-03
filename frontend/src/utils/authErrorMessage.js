const TECHNICAL_MESSAGE_PATTERNS = [
  /request failed with status code/i,
  /^network error$/i,
  /^timeout of \d+ms exceeded$/i,
  /econnaborted/i,
  /err_network/i,
  /axios/i,
  /^error:\s/i,
  /\bat\s.+:\d+:\d+\b/,
  /stack trace/i,
  /internal server error/i,
  /^\[object object\]$/i,
];

const BACKEND_MESSAGE_MAP = [
  {
    test: (value) => /already exists|email.*taken|duplicate.*email/i.test(value),
    key: "emailExists",
    redirectStep: 1,
    field: "email",
  },
  {
    test: (value) => /password does not meet|password must contain|password must be at least/i.test(value),
    key: "passwordRequirements",
    redirectStep: 1,
    field: "password",
  },
  {
    test: (value) => /valid email address|email is invalid|must be an email/i.test(value),
    key: "invalidEmail",
    redirectStep: 1,
    field: "email",
  },
  {
    test: (value) => /name must be at least|name is too short/i.test(value),
    key: "nameTooShort",
    redirectStep: 1,
    field: "name",
  },
  {
    test: (value) => /invalid credentials|wrong password|incorrect password/i.test(value),
    key: "invalidCredentials",
  },
  {
    test: (value) => /account is not active|account inactive|not active/i.test(value),
    key: "accountInactive",
  },
  {
    test: (value) => /account is locked|too many attempts|locked until/i.test(value),
    key: "accountLocked",
  },
  {
    test: (value) => /verification code|two.?factor|2fa/i.test(value),
    key: "twoFactorRequired",
  },
  {
    test: (value) => /token.*expired|expired token|link.*expired/i.test(value),
    key: "tokenExpired",
  },
  {
    test: (value) => /invalid token|token is invalid|invalid link/i.test(value),
    key: "invalidToken",
  },
  {
    test: (value) => /invitation.*expired|invite.*expired/i.test(value),
    key: "invitationExpired",
  },
  {
    test: (value) => /invitation.*invalid|invite.*invalid|invitation not found/i.test(value),
    key: "invitationInvalid",
  },
  {
    test: (value) => /already accepted|invitation.*accepted/i.test(value),
    key: "invitationAlreadyAccepted",
  },
  {
    test: (value) => /owner role not found|contact support/i.test(value),
    key: "onboardingSetupFailed",
  },
  {
    test: (value) => /organization name must|organization name is required/i.test(value),
    key: "organizationNameInvalid",
  },
  {
    test: (value) => /too many requests|rate limit/i.test(value),
    key: "rateLimit",
  },
  {
    test: (value) => /csrf|forbidden/i.test(value),
    key: "forbidden",
  },
];

function isTechnicalMessage(message) {
  const value = String(message || "").trim();
  if (!value) return true;
  return TECHNICAL_MESSAGE_PATTERNS.some((pattern) => pattern.test(value));
}

function normalizeMessages(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.flatMap((item) => normalizeMessages(item));
  }
  if (typeof value === "object") {
    if (typeof value.message === "string" || Array.isArray(value.message)) {
      return normalizeMessages(value.message);
    }
    return [];
  }
  return [String(value)];
}

export function extractApiMessages(error) {
  const data = error?.response?.data;
  const candidates = [
    data?.message,
    data?.error?.message,
    data?.error,
    typeof data === "string" ? data : null,
  ];

  const messages = candidates.flatMap((candidate) => normalizeMessages(candidate)).filter(Boolean);

  if (messages.length > 0) {
    return messages;
  }

  if (error?.message && !isTechnicalMessage(error.message)) {
    return [error.message];
  }

  return [];
}

export function isNetworkError(error) {
  if (!error?.response) {
    const message = String(error?.message || "").toLowerCase();
    return (
      !message.includes("status code") &&
      (message.includes("network") ||
        message.includes("timeout") ||
        message.includes("fetch") ||
        error?.code === "ECONNABORTED" ||
        error?.code === "ERR_NETWORK")
    );
  }
  return false;
}

function matchKnownMessage(messages, t) {
  const joined = messages.join(" ").toLowerCase();

  for (const rule of BACKEND_MESSAGE_MAP) {
    if (rule.test(joined)) {
      return {
        message: t(`authErrors.${rule.key}`),
        redirectStep: rule.redirectStep,
        field: rule.field,
        code: rule.key,
      };
    }
  }

  return null;
}

function resolveByStatus(status, context, t) {
  if (status === 429) {
    return t("authErrors.rateLimit");
  }
  if (status === 403) {
    return t("authErrors.forbidden");
  }
  if (status === 401 && context === "login") {
    return t("authErrors.invalidCredentials");
  }
  if (status === 409 && (context === "register" || context === "auth")) {
    return t("authErrors.emailExists");
  }
  if (status === 400) {
    return t("authErrors.invalidRequest");
  }
  if (status === 404 && context === "invitation") {
    return t("authErrors.invitationInvalid");
  }
  if (status === 410 && context === "invitation") {
    return t("authErrors.invitationExpired");
  }
  if (status >= 500) {
    return t("authErrors.serverError");
  }
  return null;
}

function getFallbackMessage(context, t) {
  const fallbacks = {
    register: "authErrors.registerFailed",
    login: "authErrors.loginFailed",
    onboarding: "authErrors.onboardingFailed",
    resetPassword: "authErrors.resetPasswordFailed",
    forgotPassword: "authErrors.forgotPasswordFailed",
    verifyEmail: "authErrors.verifyEmailFailed",
    invitation: "authErrors.invitationFailed",
    oauth: "authErrors.oauthFailed",
  };

  return t(fallbacks[context] || "authErrors.generic");
}

export function resolveAuthError(error, t, context = "auth") {
  if (!error) {
    return getFallbackMessage(context, t);
  }

  if (typeof error === "string") {
    if (isTechnicalMessage(error)) {
      return getFallbackMessage(context, t);
    }
    const matched = matchKnownMessage([error], t);
    return matched?.message || error;
  }

  if (context === "login" && (error.response?.status === 428 || error.response?.data?.twoFactorRequired)) {
    return t("authErrors.twoFactorSent");
  }

  if (isNetworkError(error)) {
    return t("authErrors.network");
  }

  const status = error.response?.status;
  const apiMessages = extractApiMessages(error);
  const friendlyMessages = apiMessages.filter((message) => !isTechnicalMessage(message) && message !== "An error occurred");

  const matched = matchKnownMessage(friendlyMessages.length > 0 ? friendlyMessages : apiMessages, t);
  if (matched) {
    return matched.message;
  }

  const statusMessage = resolveByStatus(status, context, t);
  if (statusMessage) {
    return statusMessage;
  }

  const firstFriendly = friendlyMessages[0];
  if (firstFriendly) {
    return firstFriendly;
  }

  return getFallbackMessage(context, t);
}

export function resolveRegisterError(error, t) {
  if (!error) {
    return { message: t("authErrors.registerFailed") };
  }

  if (typeof error === "string") {
    return { message: resolveAuthError(error, t, "register") };
  }

  if (isNetworkError(error)) {
    return { message: t("authErrors.network") };
  }

  const apiMessages = extractApiMessages(error);
  const friendlyMessages = apiMessages.filter((message) => !isTechnicalMessage(message) && message !== "An error occurred");
  const matched = matchKnownMessage(friendlyMessages.length > 0 ? friendlyMessages : apiMessages, t);

  if (matched) {
    return matched;
  }

  const status = error.response?.status;
  if (status === 409) {
    return {
      message: t("authErrors.emailExists"),
      redirectStep: 1,
      field: "email",
    };
  }

  return {
    message: resolveByStatus(status, "register", t) || getFallbackMessage("register", t),
  };
}

const RETURN_PATH_STORAGE_KEY = "mongez.return_path";
const OAUTH_CALLBACK_PATH = "/oauth/callback";

function getPathFromLocationLike(value) {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "object" && typeof value.pathname === "string") {
    return `${value.pathname}${value.search || ""}${value.hash || ""}`;
  }

  return "";
}

export function getCurrentPath() {
  if (typeof window === "undefined") {
    return "/";
  }

  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

export function normalizeReturnPath(value) {
  if (typeof window === "undefined") {
    return "";
  }

  const rawPath = getPathFromLocationLike(value).trim();

  if (!rawPath) {
    return "";
  }

  try {
    const resolvedUrl = new URL(rawPath, window.location.origin);

    if (resolvedUrl.origin !== window.location.origin) {
      return "";
    }

    const normalizedPath = `${resolvedUrl.pathname}${resolvedUrl.search}${resolvedUrl.hash}`;

    if (!normalizedPath.startsWith("/") || normalizedPath.startsWith(OAUTH_CALLBACK_PATH)) {
      return "";
    }

    return normalizedPath;
  } catch {
    return "";
  }
}

export function rememberReturnPath(path = getCurrentPath()) {
  if (typeof window === "undefined") {
    return "";
  }

  const normalizedPath = normalizeReturnPath(path);

  if (normalizedPath) {
    window.sessionStorage.setItem(RETURN_PATH_STORAGE_KEY, normalizedPath);
  }

  return normalizedPath;
}

export function getRememberedReturnPath() {
  if (typeof window === "undefined") {
    return "";
  }

  return normalizeReturnPath(window.sessionStorage.getItem(RETURN_PATH_STORAGE_KEY));
}

export function clearRememberedReturnPath() {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.removeItem(RETURN_PATH_STORAGE_KEY);
}

export function resolveReturnPath({ fallback = "/", search, stateFrom } = {}) {
  const statePath = normalizeReturnPath(stateFrom);

  if (statePath) {
    return statePath;
  }

  const effectiveSearch =
    typeof search === "string" ? search : typeof window !== "undefined" ? window.location.search : "";
  const queryPath = normalizeReturnPath(new URLSearchParams(effectiveSearch).get("redirect"));

  if (queryPath) {
    return queryPath;
  }

  const rememberedPath = getRememberedReturnPath();

  if (rememberedPath) {
    return rememberedPath;
  }

  return normalizeReturnPath(fallback) || fallback;
}

export function consumeReturnPath(options = {}) {
  const nextPath = resolveReturnPath(options);
  clearRememberedReturnPath();
  return nextPath;
}

export function buildLoginRedirectPath(path = getCurrentPath()) {
  const normalizedPath = normalizeReturnPath(path);

  if (!normalizedPath) {
    return "/login";
  }

  rememberReturnPath(normalizedPath);
  return `/login?redirect=${encodeURIComponent(normalizedPath)}`;
}

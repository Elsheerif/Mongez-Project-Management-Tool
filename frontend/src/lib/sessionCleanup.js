import { queryClient } from "./queryClient";
import { clearTokens } from "../services/api/tokenService";
import { clearRememberedReturnPath } from "./returnNavigation";

const PRESERVED_LOCAL_STORAGE_KEYS = new Set(["theme", "mongez.language"]);
const LOCAL_STORAGE_PREFIXES_TO_CLEAR = ["mongez.", "mongez-"];
const LOCAL_STORAGE_EXACT_KEYS_TO_CLEAR = new Set([
  "activeSpaceId",
  "pendingOnboarding",
  "pending_invitation_token",
  "accessToken",
  "refreshToken",
]);
const SESSION_STORAGE_PREFIXES_TO_CLEAR = ["mongez."];
const SESSION_STORAGE_EXACT_KEYS_TO_CLEAR = new Set(["pendingOnboardingSession"]);

function clearMatchingStorage(storage, prefixes, exactKeys, preservedKeys = new Set()) {
  if (!storage) {
    return;
  }

  const keys = [];

  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key) {
      keys.push(key);
    }
  }

  keys.forEach((key) => {
    if (preservedKeys.has(key)) {
      return;
    }

    if (exactKeys.has(key) || prefixes.some((prefix) => key.startsWith(prefix))) {
      storage.removeItem(key);
    }
  });
}

export function clearClientSessionData() {
  clearTokens();
  clearRememberedReturnPath();
  queryClient.clear();

  if (typeof window === "undefined") {
    return;
  }

  clearMatchingStorage(
    window.localStorage,
    LOCAL_STORAGE_PREFIXES_TO_CLEAR,
    LOCAL_STORAGE_EXACT_KEYS_TO_CLEAR,
    PRESERVED_LOCAL_STORAGE_KEYS,
  );
  clearMatchingStorage(
    window.sessionStorage,
    SESSION_STORAGE_PREFIXES_TO_CLEAR,
    SESSION_STORAGE_EXACT_KEYS_TO_CLEAR,
  );
}

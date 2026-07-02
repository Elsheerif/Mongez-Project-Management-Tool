import { extractApiMessages, isNetworkError, resolveAuthError } from "./authErrorMessage";

export function getErrorMessage(error, fallbackMessage) {
  const apiMessages = extractApiMessages(error);
  const friendlyMessage = apiMessages.find(Boolean);

  if (friendlyMessage) {
    return friendlyMessage;
  }

  if (isNetworkError(error)) {
    return fallbackMessage;
  }

  const rawMessage = error?.message;
  if (rawMessage && !/request failed with status code/i.test(rawMessage)) {
    return rawMessage;
  }

  return fallbackMessage;
}

export { resolveAuthError };

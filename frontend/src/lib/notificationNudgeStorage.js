import { readStorageJson, writeStorageJson } from "../utils/browserStorage";

const NOTIFICATION_NUDGE_STATE_KEY = "mongez.notificationNudgeState";

export function shouldShowNotificationNudge(notificationId) {
  if (!notificationId) {
    return false;
  }

  const state = readStorageJson(NOTIFICATION_NUDGE_STATE_KEY, {});
  return state.lastDismissedId !== notificationId;
}

export function dismissNotificationNudge(notificationId) {
  return writeStorageJson(NOTIFICATION_NUDGE_STATE_KEY, {
    lastDismissedId: notificationId,
    dismissedAt: new Date().toISOString(),
  });
}

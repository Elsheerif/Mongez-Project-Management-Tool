const listeners = new Set();

let lastPushedId = null;
let lastPushedAt = 0;

export function subscribeNotificationToast(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function pushNotificationToast(notification) {
  if (!notification?.id) {
    return;
  }

  const now = Date.now();
  if (notification.id === lastPushedId && now - lastPushedAt < 2500) {
    return;
  }

  lastPushedId = notification.id;
  lastPushedAt = now;

  listeners.forEach((listener) => {
    listener(notification);
  });
}

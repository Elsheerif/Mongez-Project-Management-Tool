const PENDING_INVITATION_TOKEN_KEY = "pending_invitation_token";

export function getPendingInvitationToken() {
  if (typeof window === "undefined") {
    return "";
  }

  return window.localStorage.getItem(PENDING_INVITATION_TOKEN_KEY) || "";
}

export function setPendingInvitationToken(token) {
  if (typeof window === "undefined" || !token) {
    return;
  }

  window.localStorage.setItem(PENDING_INVITATION_TOKEN_KEY, token);
}

export function clearPendingInvitationToken() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(PENDING_INVITATION_TOKEN_KEY);
}

export function buildInvitationPath(token) {
  if (!token) {
    return "/invitation";
  }

  return `/invitation?token=${encodeURIComponent(token)}`;
}

export function resolveInviteRegistrationToken(searchParams) {
  const queryToken = searchParams?.get?.("invite") || "";
  const storedToken = getPendingInvitationToken();
  return queryToken || storedToken || "";
}

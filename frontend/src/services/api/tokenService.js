const LOGGED_IN_KEY = "mongez.logged_in";

export const getAccessToken = () => {
  return localStorage.getItem(LOGGED_IN_KEY) === "true" ? "session_active" : null;
};

export const getRefreshToken = () => {
  return localStorage.getItem(LOGGED_IN_KEY) === "true" ? "session_active" : null;
};

export const setTokens = () => {
  localStorage.setItem(LOGGED_IN_KEY, "true");
};

export const clearTokens = () => {
  localStorage.removeItem(LOGGED_IN_KEY);
};
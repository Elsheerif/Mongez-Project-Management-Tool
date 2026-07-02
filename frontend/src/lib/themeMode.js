const THEME_STORAGE_KEY = "theme";
const DEFAULT_THEME_MODE = "light";

export function getStoredThemeMode() {
  if (typeof window === "undefined") {
    return DEFAULT_THEME_MODE;
  }

  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  return storedTheme === "dark" ? "dark" : DEFAULT_THEME_MODE;
}

export function applyThemeMode(mode) {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.classList.toggle("dark", mode === "dark");
}

export { DEFAULT_THEME_MODE, THEME_STORAGE_KEY };

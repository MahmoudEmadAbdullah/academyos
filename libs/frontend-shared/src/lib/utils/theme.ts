export const THEME_COOKIE = "theme";

export type ThemeMode = "light" | "dark";

export function applyTheme(theme: ThemeMode) {
  document.cookie = `${THEME_COOKIE}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

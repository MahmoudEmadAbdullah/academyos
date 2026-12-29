"use client";

import { useEffect, useSyncExternalStore } from "react";
import { IconMoon, IconSun } from "@easy-edu/icons";

const STORAGE_KEY = "theme";
const listeners = new Set<() => void>();

const isDark = () => document.documentElement.classList.contains("dark");

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const readPreference = (systemDark: boolean): boolean => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? stored === "dark" : systemDark;
  } catch {
    return systemDark;
  }
};

const apply = (dark: boolean) => {
  document.documentElement.classList.toggle("dark", dark);
  listeners.forEach((listener) => listener());
};

export function ThemeToggle({ toLight, toDark, compact }: { toLight: string; toDark: string; compact?: boolean }) {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystem = (event: MediaQueryListEvent) => {
      try {
        if (localStorage.getItem(STORAGE_KEY)) return;
      } catch {
      }
      apply(event.matches);
    };
    media.addEventListener("change", onSystem);

    const resync = () => apply(readPreference(media.matches));
    const onShow = (event: PageTransitionEvent) => event.persisted && resync();
    const onStorage = (event: StorageEvent) => (event.key === STORAGE_KEY || event.key === null) && resync();
    window.addEventListener("pageshow", onShow);
    window.addEventListener("storage", onStorage);

    return () => {
      media.removeEventListener("change", onSystem);
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = () => {
    const next = !dark;
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {
    }
    apply(next);
  };

  const label = dark ? toLight : toDark;

  if (compact) {
    return (
      <button type="button" className="nav-tg" onClick={toggle} aria-label={label} title={label}>
        {dark ? <IconSun className="i" aria-hidden="true" /> : <IconMoon className="i" aria-hidden="true" />}
      </button>
    );
  }

  return (
    <button type="button" className="foot-tg" onClick={toggle}>
      {dark ? <IconSun className="i" aria-hidden="true" /> : <IconMoon className="i" aria-hidden="true" />}
      {label}
    </button>
  );
}

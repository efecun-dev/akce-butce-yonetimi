"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_THEME,
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";

const LIGHT_QUERY = "(prefers-color-scheme: light)";

function readPreference(): ThemePreference {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    if (value === "dark" || value === "light" || value === "system") return value;
  } catch {
    // localStorage kapalıysa varsayılan tema kullanılır
  }
  return DEFAULT_THEME;
}

function resolve(preference: ThemePreference): ResolvedTheme {
  if (preference !== "system") return preference;
  return window.matchMedia(LIGHT_QUERY).matches ? "light" : "dark";
}

function apply(preference: ThemePreference) {
  const root = document.documentElement;
  root.dataset.theme = resolve(preference);
  root.dataset.themePref = preference;
}

/** Tema değişirken renk geçiş animasyonlarını bir kare için kapatır; aksi halde öğeler griye solarak geçer. */
function withoutTransitions(run: () => void) {
  const style = document.createElement("style");
  style.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.appendChild(style);
  run();
  // stilin uygulanması için yeniden hesaplamaya zorla, sonra kaldır
  void window.getComputedStyle(document.body).opacity;
  requestAnimationFrame(() => style.remove());
}

export function setThemePreference(preference: ThemePreference) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // kaydedilemese de bu oturumda uygulanır
  }
  withoutTransitions(() => apply(preference));
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia(LIGHT_QUERY);
  const onSystemChange = () => {
    if (readPreference() === "system") withoutTransitions(() => apply("system"));
    onChange();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    apply(readPreference());
    onChange();
  };
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  media.addEventListener("change", onSystemChange);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
    media.removeEventListener("change", onSystemChange);
  };
}

/** Kayıtlı tema tercihini okur; sekmeler arası ve sistem değişikliklerini izler. */
export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, readPreference, () => DEFAULT_THEME);
}

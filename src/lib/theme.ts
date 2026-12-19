export type ThemePreference = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";

export const THEME_STORAGE_KEY = "akce-tema";
export const THEME_CHANGE_EVENT = "akce-tema-degisti";
export const DEFAULT_THEME: ThemePreference = "dark";

/**
 * Sayfa çizilmeden önce <head> içinde çalışır; böylece açık temada açılışta koyu ekran yanıp sönmez.
 * React'ten bağımsız, küçük ve hata vermeyen düz bir betik olmalı.
 */
export const themeInitScript = `(function(){try{var p=localStorage.getItem("${THEME_STORAGE_KEY}");if(p!=="light"&&p!=="dark"&&p!=="system")p="${DEFAULT_THEME}";var t=p==="system"?(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):p;var d=document.documentElement;d.dataset.theme=t;d.dataset.themePref=p;}catch(e){}})();`;

"use client";

import { useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "@phosphor-icons/react";

type Mode = "light" | "dark";

const MEDIA = "(prefers-color-scheme: dark)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(MEDIA);
  media.addEventListener("change", onChange);
  window.addEventListener("themechange", onChange);
  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener("themechange", onChange);
  };
}

function effectiveMode(): Mode {
  const forced = document.documentElement.dataset.theme;
  if (forced === "light" || forced === "dark") return forced;
  return window.matchMedia(MEDIA).matches ? "dark" : "light";
}

export function ThemeToggle() {
  const mode = useSyncExternalStore(subscribe, effectiveMode, () => "light" as Mode);

  const toggle = () => {
    const system: Mode = window.matchMedia(MEDIA).matches ? "dark" : "light";
    const next: Mode = effectiveMode() === "dark" ? "light" : "dark";
    try {
      if (next === system) {
        // Back in sync with the OS: drop the override entirely.
        delete document.documentElement.dataset.theme;
        localStorage.removeItem("theme");
      } else {
        document.documentElement.dataset.theme = next;
        localStorage.setItem("theme", next);
      }
    } catch {
      document.documentElement.dataset.theme = next;
    }
    window.dispatchEvent(new Event("themechange"));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className="fixed top-5 right-4 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-foreground/20 bg-background/70 backdrop-blur-md transition-colors duration-300 hover:border-foreground sm:top-6 sm:right-8"
    >
      {mode === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />}
    </button>
  );
}

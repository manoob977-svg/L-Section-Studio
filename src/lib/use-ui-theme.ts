"use client";

import { useEffect, useState } from "react";
import { getStoredUiTheme } from "@/lib/storage";

/**
 * Reactive UI theme hook defaulting to Light Mode on fresh load/refresh
 * while staying synchronized with runtime Light/Dark mode toggles.
 */
export function useUiTheme(): "light" | "dark" {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    setTheme(getStoredUiTheme());

    const handleThemeEvent = (e: Event) => {
      const detail = (e as CustomEvent<"light" | "dark">).detail;
      if (detail === "light" || detail === "dark") {
        setTheme(detail);
      } else {
        setTheme(getStoredUiTheme());
      }
    };

    const observer = new MutationObserver(() => {
      setTheme(getStoredUiTheme());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("als-theme-change", handleThemeEvent);
    return () => {
      window.removeEventListener("als-theme-change", handleThemeEvent);
      observer.disconnect();
    };
  }, []);

  return theme;
}

"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Theme } from "@carbon/react";

interface ThemeContextValue {
  theme: "white" | "g100";
  toggleTheme: () => void;
}

const THEME_STORAGE_KEY = "v0plex-theme";

const ThemeContext = createContext<ThemeContextValue>({
  theme: "g100",
  toggleTheme: () => {},
});

export function useCarbonTheme() {
  return useContext(ThemeContext);
}

export function CarbonThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"white" | "g100">("g100");

  useEffect(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) || localStorage.getItem("cds-theme");
    if (saved === "g100" || saved === "white") {
      setTheme(saved);
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.body.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => prev === "white" ? "g100" : "white");
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <Theme theme={theme}>{children}</Theme>
    </ThemeContext.Provider>
  );
}

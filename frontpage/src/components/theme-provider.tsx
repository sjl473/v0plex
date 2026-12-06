"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Theme } from "@carbon/react";

interface ThemeContextValue {
  theme: "white" | "g100";
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "white",
  toggleTheme: () => {},
});

export function useCarbonTheme() {
  return useContext(ThemeContext);
}

export function CarbonThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"white" | "g100">("white");

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("cds-theme") : null;
    if (saved === "g100" || saved === "white") {
      setTheme(saved);
    }
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", theme);
      document.body.setAttribute("data-theme", theme);
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "white" ? "g100" : "white";
      if (typeof window !== "undefined") {
        localStorage.setItem("cds-theme", next);
      }
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <Theme theme={theme}>{children}</Theme>
    </ThemeContext.Provider>
  );
}

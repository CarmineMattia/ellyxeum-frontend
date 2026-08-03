"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeType = "dark" | "light" | "retro" | "cyberpunk";

interface ThemeContextType {
  theme: ThemeType;
  setTheme: (theme: ThemeType) => void;
  themes: ThemeType[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = "ellyxeum-theme";
const AVAILABLE_THEMES: ThemeType[] = ["dark", "light", "retro", "cyberpunk"];

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeType>("dark");
  const [mounted, setMounted] = useState(false);

  // Load theme from localStorage on mount
  useEffect(() => {
    setMounted(true);
    const savedTheme = localStorage.getItem(STORAGE_KEY) as ThemeType;
    if (savedTheme && AVAILABLE_THEMES.includes(savedTheme)) {
      setThemeState(savedTheme);
      applyTheme(savedTheme);
    } else {
      applyTheme("dark");
    }
  }, []);

  // Apply theme to document
  const applyTheme = (newTheme: ThemeType) => {
    const root = document.documentElement;

    // Remove all theme data attributes
    AVAILABLE_THEMES.forEach((t) => {
      root.removeAttribute(`data-theme-${t}`);
    });

    // Set new theme data attribute
    root.setAttribute("data-theme", newTheme);

    // Update color-scheme meta for browser chrome
    const colorScheme = newTheme === "light" ? "light" : "dark";
    root.style.colorScheme = colorScheme;
  };

  const setTheme = (newTheme: ThemeType) => {
    setThemeState(newTheme);
    localStorage.setItem(STORAGE_KEY, newTheme);
    applyTheme(newTheme);
  };

  // Prevent flash of unstyled content
  if (!mounted) {
    return null;
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        themes: AVAILABLE_THEMES,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

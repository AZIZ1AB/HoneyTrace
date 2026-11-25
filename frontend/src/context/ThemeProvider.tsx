import { useLayoutEffect, useState } from "react";
import type { ReactNode } from "react";
import { ThemeContext } from "./themeContext";
import type { Theme } from "./themeContext";

const storageKey = "honeytrace-theme";

function getStoredTheme(): Theme {
  const storedTheme = window.localStorage.getItem(storageKey);
  return storedTheme === "dark" || storedTheme === "glass" || storedTheme === "glass-bold"
    ? storedTheme
    : "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getStoredTheme);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(storageKey, theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

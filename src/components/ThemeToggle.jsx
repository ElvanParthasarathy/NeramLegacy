import { useEffect, useState } from "react";

const ThemeToggle = () => {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("theme") || "auto";
  });

  useEffect(() => {
    const root = document.documentElement;

    const applyTheme = (mode) => {
      root.classList.remove("light", "dark");

      if (mode === "light") root.classList.add("light");
      else if (mode === "dark") root.classList.add("dark");
      else {
        const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        root.classList.add(systemDark ? "dark" : "light");
      }
    };

    applyTheme(theme);

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const systemThemeListener = () => {
      if (theme === "auto") applyTheme("auto");
    };

    mediaQuery.addEventListener("change", systemThemeListener);
    return () => mediaQuery.removeEventListener("change", systemThemeListener);
  }, [theme]);

  const handleToggle = () => {
    const next = theme === "auto" ? "light" : theme === "light" ? "dark" : "auto";
    setTheme(next);
    localStorage.setItem("theme", next);
  };

  return (
    <button
      onClick={handleToggle}
      title={`Theme: ${theme}`}
      style={{
        position: "fixed",
        top: 12,
        right: 12,
        background: "none",
        border: "1px solid #aaa",
        padding: "0.4rem 0.6rem",
        borderRadius: "8px",
        cursor: "pointer",
        zIndex: 1000,
        fontSize: "0.85rem"
      }}
    >
      {theme === "auto" ? "🌓 Auto" : theme === "light" ? "🌞 Light" : "🌙 Dark"}
    </button>
  );
};

export default ThemeToggle;

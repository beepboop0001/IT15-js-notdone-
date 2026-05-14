import { useEffect, useState } from "react";

const KEY = "brewlytics.theme";
type Mode = "light" | "dark";

function apply(mode: Mode) {
  const root = document.documentElement;
  root.classList.toggle("dark", mode === "dark");
}

export function useTheme() {
  const [mode, setMode] = useState<Mode>("light");

  useEffect(() => {
    const stored = (localStorage.getItem(KEY) as Mode | null) ?? "light";
    setMode(stored);
    apply(stored);
  }, []);

  const toggle = () => {
    const next: Mode = mode === "dark" ? "light" : "dark";
    setMode(next);
    localStorage.setItem(KEY, next);
    apply(next);
  };

  return { mode, toggle };
}

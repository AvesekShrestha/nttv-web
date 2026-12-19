import { useCallback, useState } from "react";

export type MapTheme = "light" | "dark";

const MAP_THEME_STORAGE_KEY = "nttv-map-theme";

function getInitialMapTheme(fallback: MapTheme): MapTheme {
  if (typeof window === "undefined") return fallback;
  try {
    const saved = window.localStorage.getItem(MAP_THEME_STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : fallback;
  } catch {
    return fallback;
  }
}

export function useMapTheme(defaultTheme: MapTheme = "light") {
  const [mapTheme, setMapTheme] = useState<MapTheme>(() =>
    getInitialMapTheme(defaultTheme),
  );

  const toggleMapTheme = useCallback(() => {
    setMapTheme((prev) => {
      const next: MapTheme = prev === "dark" ? "light" : "dark";
      try {
        window.localStorage.setItem(MAP_THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors (private browsing / quota)
      }
      return next;
    });
  }, []);

  return {
    mapTheme,
    isDark: mapTheme === "dark",
    toggleMapTheme,
  };
}

export const themeTokens = {
  light: {
    // App
    appBackground: "#f8fafc",
    canvasBackground: "#ffffff",

    // Surfaces
    background: "#ffffff",
    surface: "#ffffff",
    surfaceElevated: "#ffffff",
    surfaceTranslucent: "rgba(255, 255, 255, 0.92)",
    surfaceHover: "#f1f5f9",
    surfaceSubtle: "#f8fafc",

    // Borders and dividers
    border: "#e5e7eb",
    borderStrong: "#d1d5db",
    borderLight: "#f1f5f9",

    // Text
    textPrimary: "#111827",
    textSecondary: "#6b7280",
    textTertiary: "#9ca3af",
    textOnAccent: "#ffffff",

    // Interactive
    accent: "#6366f1",
    accentHover: "#4f46e5",
    accentMuted: "#eef2ff",
    accentSoft: "rgba(99, 102, 241, 0.12)",

    // Selection (canvas)
    selection: "rgba(99, 102, 241, 0.12)",
    selectionBorder: "#6366f1",
    focusRing: "rgba(99, 102, 241, 0.45)",

    // Semantic
    danger: "#ef4444",
    dangerHover: "#dc2626",
    dangerSoft: "rgba(239, 68, 68, 0.12)",

    success: "#22c55e",
    successSoft: "rgba(34, 197, 94, 0.12)",

    warning: "#f59e0b",
    warningSoft: "rgba(245, 158, 11, 0.12)",

    info: "#3b82f6",
    infoSoft: "rgba(59, 130, 246, 0.12)",

    // Grid / canvas
    gridLine: "rgba(15, 23, 42, 0.06)",
    gridLineStrong: "rgba(15, 23, 42, 0.10)",

    // Shadows
    shadowSm: "0 1px 2px 0 rgba(15, 23, 42, 0.05)",
    shadowMd: "0 6px 16px -4px rgba(15, 23, 42, 0.12), 0 2px 4px -2px rgba(15, 23, 42, 0.06)",
    shadowLg: "0 20px 35px -10px rgba(15, 23, 42, 0.18), 0 10px 18px -10px rgba(15, 23, 42, 0.10)",
    shadowXl: "0 30px 60px -15px rgba(15, 23, 42, 0.25)",
  },

  dark: {
    // App
    appBackground: "#020617",
    canvasBackground: "#0f172a",

    // Surfaces
    background: "#0f172a",
    surface: "#1e293b",
    surfaceElevated: "#1e293b",
    surfaceTranslucent: "rgba(15, 23, 42, 0.92)",
    surfaceHover: "#334155",
    surfaceSubtle: "#0f172a",

    // Borders and dividers
    border: "#334155",
    borderStrong: "#475569",
    borderLight: "#1e293b",

    // Text
    textPrimary: "#f8fafc",
    textSecondary: "#cbd5e1",
    textTertiary: "#94a3b8",
    textOnAccent: "#0f172a",

    // Interactive
    accent: "#818cf8",
    accentHover: "#a5b4fc",
    accentMuted: "rgba(129, 140, 248, 0.16)",
    accentSoft: "rgba(129, 140, 248, 0.20)",

    // Selection
    selection: "rgba(129, 140, 248, 0.18)",
    selectionBorder: "#818cf8",
    focusRing: "rgba(129, 140, 248, 0.55)",

    // Semantic
    danger: "#f87171",
    dangerHover: "#fca5a5",
    dangerSoft: "rgba(248, 113, 113, 0.18)",

    success: "#4ade80",
    successSoft: "rgba(74, 222, 128, 0.18)",

    warning: "#fbbf24",
    warningSoft: "rgba(251, 191, 36, 0.18)",

    info: "#60a5fa",
    infoSoft: "rgba(96, 165, 250, 0.18)",

    // Grid / canvas
    gridLine: "rgba(148, 163, 184, 0.08)",
    gridLineStrong: "rgba(148, 163, 184, 0.14)",

    // Shadows
    shadowSm: "0 1px 2px 0 rgba(0, 0, 0, 0.4)",
    shadowMd: "0 6px 16px -4px rgba(0, 0, 0, 0.55), 0 2px 4px -2px rgba(0, 0, 0, 0.4)",
    shadowLg: "0 20px 35px -10px rgba(0, 0, 0, 0.65), 0 10px 18px -10px rgba(0, 0, 0, 0.5)",
    shadowXl: "0 30px 60px -15px rgba(0, 0, 0, 0.75)",
  },
};

export type Theme = "light" | "dark";

export function getTokens(theme: Theme) {
  return themeTokens[theme];
}

/**
 * Centralized z-index scale. Use these values instead of arbitrary numbers
 * so layers always compose correctly.
 *
 *   canvas      0   — base
 *   empty hint  10  — under everything but on top of canvas paint
 *   zoom pill   30
 *   style panel 35
 *   toolbar     40  — top bar
 *   text editor 45  — over canvas, under toolbar
 *   toast       50  — bottom of screen, never overlaps toolbar
 *   modal bg    60
 *   modal       65
 */
export const Z = {
  canvas: 0,
  emptyHint: 10,
  zoom: 30,
  // Text editor stays BELOW the toolbar — when typing near the top of the
  // canvas, the toolbar must remain reachable.
  textEditor: 35,
  panel: 35,
  toolbar: 40,
  toast: 50,
  tooltip: 55,
  modalBackdrop: 60,
  modal: 65,
} as const;

import type { CSSProperties } from "react";

// Organization theme colors — the Tailwind CSS default palette (600 shade),
// values copied from tailwindcss/theme.css. Stored on Organization.themeColor
// by name; the oklch value is applied as the `--primary` CSS variable.

export const themeColors = {
  red: "oklch(57.7% 0.245 27.325)",
  orange: "oklch(64.6% 0.222 41.116)",
  amber: "oklch(66.6% 0.179 58.318)",
  green: "oklch(62.7% 0.194 149.214)",
  emerald: "oklch(59.6% 0.145 163.225)",
  teal: "oklch(60% 0.118 184.704)",
  cyan: "oklch(60.9% 0.126 221.723)",
  sky: "oklch(58.8% 0.158 241.966)",
  blue: "oklch(54.6% 0.245 262.881)",
  indigo: "oklch(51.1% 0.262 276.966)",
  violet: "oklch(54.1% 0.281 293.009)",
  purple: "oklch(55.8% 0.288 302.321)",
  fuchsia: "oklch(59.1% 0.293 322.896)",
  pink: "oklch(59.2% 0.249 0.584)",
  rose: "oklch(58.6% 0.253 17.585)",
} as const;

export type ThemeColor = keyof typeof themeColors;

export const DEFAULT_THEME_COLOR: ThemeColor = "blue";

export function isThemeColor(value: unknown): value is ThemeColor {
  return typeof value === "string" && value in themeColors;
}

export function resolveThemeColor(value: string | null | undefined): string {
  return themeColors[isThemeColor(value) ? value : DEFAULT_THEME_COLOR];
}

/**
 * CSS custom properties that apply an organization's theme color:
 * `--primary` drives buttons/badges, `--ring` the focus rings, and the
 * accent variables give menu items a tinted hover/active background with
 * theme-colored text (sidebar nav, dropdown items).
 */
export function themeVariables(
  color: string | null | undefined,
): Record<string, string> {
  const value = resolveThemeColor(color);
  const tint = `color-mix(in oklab, ${value} 12%, transparent)`;
  return {
    "--primary": value,
    "--sidebar-primary": value,
    "--ring": value,
    "--sidebar-ring": value,
    "--accent": tint,
    "--accent-foreground": value,
    "--sidebar-accent": tint,
    "--sidebar-accent-foreground": value,
  };
}

export function themeStyle(color: string | null | undefined) {
  return themeVariables(color) as CSSProperties;
}

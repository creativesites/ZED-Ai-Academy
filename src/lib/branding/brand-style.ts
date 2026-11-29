import type React from "react";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/brand";

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function normalizeBrandHex(hex?: string | null): string {
  const trimmed = (hex || "").trim();
  if (HEX_COLOR_RE.test(trimmed)) return trimmed;
  return DEFAULT_PRIMARY_COLOR;
}

/**
 * Computes accessible foreground ("#ffffff" or "#09152b") against a 6-digit hex color
 * using relative luminance per WCAG 2.1.
 */
export function contrastForeground(hex: string): string {
  const clean = normalizeBrandHex(hex).slice(1);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return L > 0.42 ? "#09152b" : "#ffffff";
}

export function brandStyle(hex?: string | null): React.CSSProperties {
  const color = normalizeBrandHex(hex);
  const fg = contrastForeground(color);
  return {
    "--primary": color,
    "--primary-foreground": fg,
    "--color-brand": color,
    "--color-brand-text": color,
    "--ring": color,
  } as React.CSSProperties;
}

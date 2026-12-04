/**
 * Brand guard: a clinic colour may only be used where it keeps text readable,
 * and never where it could be confused with the fixed safety colours.
 */
export const FALLBACK_ACCENT = "#2F4B3C";
const SAFETY = { normal: "#367052", flag: "#B3261E" };

type RGB = [number, number, number];

export function parseHex(hex: string): RGB | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function toHex([r, g, b]: RGB): string {
  return "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
}

function channel(v: number) {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance(rgb: RGB): number {
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
}

export function contrastRatio(a: RGB, b: RGB): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function hue([r, g, b]: RGB): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const d = max - min;
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function saturation([r, g, b]: RGB): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

function hueDistance(a: number, b: number) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

export type GuardResult = {
  color: string;
  adjusted: boolean;
  usedFallback: boolean;
  reason?: "invalid" | "too_close_to_safety" | "darkened";
  contrastWithWhite: number;
};

/**
 * Returns a colour that carries white text at ≥ 4.5:1. Colours whose hue sits
 * next to the safety red or green fall back to GRAFT's own accent.
 */
export function guardAccent(input: string): GuardResult {
  const rgb = parseHex(input);
  const white: RGB = [255, 255, 255];
  if (!rgb) {
    const fb = parseHex(FALLBACK_ACCENT)!;
    return { color: FALLBACK_ACCENT, adjusted: true, usedFallback: true, reason: "invalid", contrastWithWhite: contrastRatio(fb, white) };
  }
  const sat = saturation(rgb);
  const h = hue(rgb);
  const nearSafety = sat > 0.35 && (hueDistance(h, hue(parseHex(SAFETY.flag)!)) < 18 || hueDistance(h, hue(parseHex(SAFETY.normal)!)) < 14);
  if (nearSafety) {
    const fb = parseHex(FALLBACK_ACCENT)!;
    return { color: FALLBACK_ACCENT, adjusted: true, usedFallback: true, reason: "too_close_to_safety", contrastWithWhite: contrastRatio(fb, white) };
  }
  let current: RGB = rgb;
  let steps = 0;
  while (contrastRatio(current, white) < 4.5 && steps < 60) {
    current = [current[0] * 0.95, current[1] * 0.95, current[2] * 0.95];
    steps++;
  }
  const color = toHex(current);
  return {
    color,
    adjusted: steps > 0,
    usedFallback: false,
    reason: steps > 0 ? "darkened" : undefined,
    contrastWithWhite: contrastRatio(parseHex(color)!, white),
  };
}

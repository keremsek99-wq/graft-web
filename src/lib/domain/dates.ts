/**
 * Date helpers working on plain ISO dates (YYYY-MM-DD) in UTC, so results never
 * depend on the server's time zone.
 */
const DAY_MS = 86_400_000;

/** The demo runs on a fixed "today" so every screen is stable and prerenderable. */
export const DEMO_TODAY = "2026-12-04";

export function toDay(iso: string): number {
  return Math.floor(Date.parse(iso.slice(0, 10) + "T00:00:00Z") / DAY_MS);
}

export function fromDay(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  return fromDay(toDay(iso) + days);
}

export function diffDays(later: string, earlier: string): number {
  return toDay(later) - toDay(earlier);
}

/** GG.AA.YYYY, the house format for Turkish screens. */
export function formatDateTr(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDateEn(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${Number(d)} ${MONTHS_EN[Number(m) - 1]} ${y}`;
}

export function formatDate(iso: string, locale: "tr" | "en"): string {
  return locale === "tr" ? formatDateTr(iso) : formatDateEn(iso);
}

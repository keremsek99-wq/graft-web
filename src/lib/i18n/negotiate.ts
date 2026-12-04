import type { Locale } from "@/lib/domain/types";

/** Picks the page language for a shared link from the visitor's Accept-Language header. */
export function localeFromAcceptLanguage(header: string | null): Locale {
  const first = (header ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  return first.startsWith("tr") ? "tr" : "en";
}

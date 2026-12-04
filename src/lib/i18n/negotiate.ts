import type { PatientLanguage } from "@/lib/domain/types";
import { SITE_LANGUAGES } from "./site";

/**
 * Picks the page language for a shared link from the visitor's Accept-Language header:
 * the highest-weighted language GRAFT supports, English otherwise.
 */
export function languageFromAcceptLanguage(header: string | null): PatientLanguage {
  const ranked = (header ?? "")
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().toLowerCase().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q ? Number(q.slice(2)) : 1;
      return { primary: tag.split("-")[0], weight: Number.isFinite(weight) ? weight : 0, index };
    })
    .filter((x) => x.primary !== "" && x.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  const match = ranked.find((x) => (SITE_LANGUAGES as string[]).includes(x.primary));
  return (match?.primary as PatientLanguage | undefined) ?? "en";
}

import type { PatientLanguage } from "@/lib/domain/types";

/**
 * Languages of the public pages behind shared links. The clinic panel itself runs
 * in Turkish and English only (LOCALES); other languages 404 there.
 */
export const SITE_LANGUAGES: PatientLanguage[] = ["tr", "en", "de", "es", "fr", "ar"];

export function hasSiteLanguage(value: string): value is PatientLanguage {
  return (SITE_LANGUAGES as string[]).includes(value);
}

export function textDirection(language: PatientLanguage): "ltr" | "rtl" {
  return language === "ar" ? "rtl" : "ltr";
}

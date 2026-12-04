import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { PUBLIC_PAGES } from "@/content/public-pages";
import { dictionaryFor, hasLocale } from "@/lib/i18n";
import { hasSiteLanguage, textDirection } from "@/lib/i18n/site";
import type { Locale, PatientLanguage } from "@/lib/domain/types";

export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!hasLocale(value)) notFound();
  return value;
}

export async function getDictionary() {
  const locale = await getLocale();
  return { locale, t: dictionaryFor(locale) };
}

/** Any language a public page exists in (the panel's two plus the other patient languages). */
export async function getSiteLanguage(): Promise<PatientLanguage> {
  const value = await lang();
  if (!hasSiteLanguage(value)) notFound();
  return value;
}

/** Text of the public link pages in the URL's language. */
export async function getPublicText() {
  const language = await getSiteLanguage();
  return { language, dir: textDirection(language), t: PUBLIC_PAGES[language] };
}

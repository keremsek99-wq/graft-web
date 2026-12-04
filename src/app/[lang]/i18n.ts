import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { dictionaryFor, hasLocale } from "@/lib/i18n";
import type { Locale } from "@/lib/domain/types";

export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!hasLocale(value)) notFound();
  return value;
}

export async function getDictionary() {
  const locale = await getLocale();
  return { locale, t: dictionaryFor(locale) };
}

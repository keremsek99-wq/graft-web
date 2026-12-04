import type { Locale } from "@/lib/domain/types";
import { en } from "./en";
import { tr, type Dictionary } from "./tr";

export const LOCALES: Locale[] = ["tr", "en"];
export const DEFAULT_LOCALE: Locale = "tr";

const dictionaries: Record<Locale, Dictionary> = { tr, en };

export function hasLocale(value: string): value is Locale {
  return (LOCALES as string[]).includes(value);
}

export function dictionaryFor(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/** Replaces {name} placeholders. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? `{${key}}`));
}

export type { Dictionary };

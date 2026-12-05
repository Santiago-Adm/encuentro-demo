import enDict from "./en.json";
import esDict from "./es.json";
import quDict from "./qu.json";
import type { IdiomaApp } from "@/types/database";

export type TranslationDictionary = typeof esDict;

export const LOCALE_COOKIE = "encuentros_idioma";

const DICTIONARIES: Record<IdiomaApp, TranslationDictionary> = {
  es: esDict,
  en: enDict,
  qu: quDict,
};

export function normalizeLocale(value?: string | null): IdiomaApp {
  if (value === "en" || value === "qu" || value === "es") {
    return value;
  }
  return "es";
}

export function getDictionary(locale: IdiomaApp): TranslationDictionary {
  return DICTIONARIES[locale] ?? esDict;
}

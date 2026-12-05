import { cookies } from "next/headers";
import { getDictionary, LOCALE_COOKIE, normalizeLocale } from "@/i18n";
import type { IdiomaApp } from "@/types/database";

export function getCurrentLocale(): IdiomaApp {
  const cookieStore = cookies();
  const raw = cookieStore.get(LOCALE_COOKIE)?.value;
  return normalizeLocale(raw);
}

export function getServerI18n() {
  const locale = getCurrentLocale();
  const dict = getDictionary(locale);
  return { locale, dict };
}

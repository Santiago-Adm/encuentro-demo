"use client";

import { createContext, useContext } from "react";
import { getDictionary, type TranslationDictionary } from "@/i18n";
import type { IdiomaApp } from "@/types/database";

interface I18nContextValue {
  locale: IdiomaApp;
  dict: TranslationDictionary;
}

const I18nContext = createContext<I18nContextValue>({
  locale: "es",
  dict: getDictionary("es"),
});

export function I18nProvider({
  initialLocale,
  children,
}: {
  initialLocale: IdiomaApp;
  children: React.ReactNode;
}) {
  const dict = getDictionary(initialLocale);
  return (
    <I18nContext.Provider value={{ locale: initialLocale, dict }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}

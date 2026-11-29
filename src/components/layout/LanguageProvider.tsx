"use client";

import * as React from "react";
import { MESSAGES, type Messages } from "@/lib/i18n";
import {
  getUserSettings,
  saveUserSettings,
  STORAGE_SYNC_EVENT,
} from "@/lib/storage";
import type { AppLocale } from "@/types/media";

interface LanguageContextValue {
  locale: AppLocale;
  setLocale: (next: AppLocale) => void;
  t: Messages;
}

const DEFAULT_CONTEXT: LanguageContextValue = {
  locale: "id",
  setLocale: () => {},
  t: MESSAGES.id,
};

const LanguageContext =
  React.createContext<LanguageContextValue>(DEFAULT_CONTEXT);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = React.useState<AppLocale>("id");

  React.useEffect(() => {
    const sync = () => {
      const next = getUserSettings().locale;
      setLocaleState(next);
      document.documentElement.lang = next;
    };
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, []);

  const setLocale = React.useCallback((next: AppLocale) => {
    const current = getUserSettings();
    setLocaleState(next);
    document.documentElement.lang = next;
    saveUserSettings({ ...current, locale: next });
  }, []);

  const value = React.useMemo<LanguageContextValue>(
    () => ({
      locale,
      setLocale,
      t: MESSAGES[locale],
    }),
    [locale, setLocale]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n(): LanguageContextValue {
  return React.useContext(LanguageContext);
}

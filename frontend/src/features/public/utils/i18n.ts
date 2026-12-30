import React from "react";
import type { Lang, TranslationKey } from "./translations";
import { translations } from "./translations";

const LANG_KEY = "hackfusion-lang";

function readLang(): Lang {
  if (typeof localStorage === "undefined") return "en";
  const stored = localStorage.getItem(LANG_KEY);
  if (stored === "hi" || stored === "mr") return stored;
  return "en";
}

interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = React.createContext<I18nContextValue>({
  lang: "en",
  setLang: () => undefined,
  t: (key) => translations.en[key] ?? key,
});

export function PublicI18nProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLangState] = React.useState<Lang>(readLang);

  function setLang(next: Lang) {
    setLangState(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // SSR or restricted environment — ignore
    }
  }

  function t(key: TranslationKey): string {
    return translations[lang][key] ?? translations.en[key] ?? key;
  }

  return React.createElement(
    I18nContext.Provider,
    { value: { lang, setLang, t } },
    children,
  );
}

export function useTranslation() {
  return React.useContext(I18nContext);
}

/** Pure helper for tests that don't mount a provider. */
export function translateStatic(
  key: TranslationKey,
  lang: Lang = "en",
): string {
  return translations[lang]?.[key] ?? translations.en[key] ?? key;
}

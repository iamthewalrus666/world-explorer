import ja from "../data/ui_ja.json";
import countriesJa from "../data/countries_ja.json";
import { createContext, useContext } from "react";
import type { Continent, Country } from "../types";

export type Lang = "ja";
export type StringKey = keyof typeof ja;

const STRINGS: Record<StringKey, string> = ja;

export function translate(_lang: Lang, key: StringKey, params?: Record<string, string | number>): string {
  let s = STRINGS[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      s = s.replace(`{${k}}`, String(v));
    }
  }
  return s;
}

export function continentLabel(lang: Lang, c: Continent): string {
  return translate(lang, `cont.${c}` as StringKey);
}

export const japaneseCountry = (c: Country) =>
  (
    countriesJa as Record<
      string,
      { name: string; capital: string; facts: string[]; animal: string | null; plant: string | null; dish: string | null }
    >
  )[c.iso2];

export const displayName = (_lang: Lang, c: Country): string => japaneseCountry(c)?.name ?? c.name;
export const displayCapital = (_lang: Lang, c: Country): string => japaneseCountry(c)?.capital ?? c.capital;

export const localeOf = (_lang: Lang) => "ja-JP";
export function detectLang(): Lang {
  return "ja";
}

export const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({
  lang: "ja",
  setLang: () => {},
});

export function useLang() {
  return useContext(LangContext);
}

export function useT() {
  const { lang } = useContext(LangContext);
  return (key: StringKey, params?: Record<string, string | number>) => translate(lang, key, params);
}
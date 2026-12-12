// 文言の取得。Obsidian の表示言語に合わせ、対応していない言語や欠けている文言は英語にする。

import { de } from "./de";
import { en, type Dictionary, type MessageKey } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { id } from "./id";
import { it } from "./it";
import { ja } from "./ja";
import { ko } from "./ko";
import { resolveLocale, type Locale } from "./locale";
import { ptBR } from "./pt-BR";
import { ru } from "./ru";
import { tr } from "./tr";
import { uk } from "./uk";
import { vi } from "./vi";
import { zh } from "./zh";
import { zhTW } from "./zh-TW";

export const DICTIONARIES: Record<Locale, Partial<Dictionary>> = {
  en,
  ja,
  zh,
  "zh-TW": zhTW,
  ko,
  fr,
  de,
  es,
  "pt-BR": ptBR,
  it,
  id,
  tr,
  uk,
  vi,
  ru,
};

export type Vars = Record<string, string | number>;

export function createTranslator(languageCode: string | null | undefined) {
  const dict = DICTIONARIES[resolveLocale(languageCode)];
  return (key: MessageKey, vars: Vars = {}): string =>
    (dict[key] ?? en[key]).replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}

export type Translate = ReturnType<typeof createTranslator>;

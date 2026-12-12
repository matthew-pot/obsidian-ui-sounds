import { describe, expect, it } from "vitest";
import { createTranslator, DICTIONARIES } from "../src/i18n";
import { en, type MessageKey } from "../src/i18n/en";
import { resolveLocale, SUPPORTED_LOCALES } from "../src/i18n/locale";

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("i18n", () => {
  it("15言語すべてに辞書がある", () => {
    expect(SUPPORTED_LOCALES).toHaveLength(15);
    for (const l of SUPPORTED_LOCALES) expect(DICTIONARIES[l]).toBeDefined();
  });

  for (const locale of SUPPORTED_LOCALES) {
    it(`${locale}：全キーがそろい、差し込み（{name} など）が英語と一致する`, () => {
      const dict = DICTIONARIES[locale];
      for (const key of Object.keys(en) as MessageKey[]) {
        const text = dict[key];
        expect(text, `${locale} に ${key} が無い`).toBeTypeOf("string");
        expect(placeholders(text!), `${locale} ${key}`).toEqual(placeholders(en[key]));
      }
      for (const key of Object.keys(dict)) expect(key in en, `${locale} に余分なキー ${key}`).toBe(true);
    });
  }

  it("言語コードを解決する（大文字小文字は区別しない。未対応は英語）", () => {
    expect(resolveLocale("ja")).toBe("ja");
    expect(resolveLocale("zh-tw")).toBe("zh-TW");
    expect(resolveLocale("pt")).toBe("en");
    expect(resolveLocale(undefined)).toBe("en");
    expect(createTranslator("de")("settings.volume")).toBe("Lautstärke");
    expect(createTranslator("xx")("notice.imported", { name: "a" })).toBe("Imported a.");
  });
});

import { describe, expect, it } from "vitest";
import { languageFromAcceptLanguage } from "../negotiate";
import { textDirection } from "../site";

describe("languageFromAcceptLanguage", () => {
  it("takes the visitor's first supported language", () => {
    expect(languageFromAcceptLanguage("de-DE,de;q=0.9,en;q=0.8")).toBe("de");
    expect(languageFromAcceptLanguage("ar-SA")).toBe("ar");
    expect(languageFromAcceptLanguage("tr-TR,tr;q=0.9")).toBe("tr");
    expect(languageFromAcceptLanguage("es-419,es;q=0.9")).toBe("es");
  });

  it("follows q weights and skips unsupported languages", () => {
    expect(languageFromAcceptLanguage("en;q=0.5, fr;q=0.9")).toBe("fr");
    expect(languageFromAcceptLanguage("pt-BR,pt;q=0.9,de;q=0.4")).toBe("de");
    expect(languageFromAcceptLanguage("fr;q=0")).toBe("en");
  });

  it("falls back to English", () => {
    expect(languageFromAcceptLanguage(null)).toBe("en");
    expect(languageFromAcceptLanguage("")).toBe("en");
    expect(languageFromAcceptLanguage("ja-JP")).toBe("en");
  });
});

describe("textDirection", () => {
  it("is right-to-left for Arabic only", () => {
    expect(textDirection("ar")).toBe("rtl");
    expect(textDirection("de")).toBe("ltr");
  });
});

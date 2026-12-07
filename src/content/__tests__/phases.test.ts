import { describe, expect, it } from "vitest";
import { INVITE_LANGUAGES } from "../invite-messages";
import { PHASES, SYMPTOMS } from "../phases";

const LANGUAGES = INVITE_LANGUAGES.map((l) => l.code);

describe("guide content", () => {
  it("has every text in every patient language", () => {
    const texts = [...PHASES.flatMap((p) => [p.name, p.cards.do, p.cards.dont, p.cards.normal]), ...SYMPTOMS.flatMap((s) => [s.label, s.explanation])];
    for (const text of texts) {
      expect(Object.keys(text).sort()).toEqual([...LANGUAGES].sort());
      for (const language of LANGUAGES) expect(text[language].trim(), `${text.en} [${language}]`).not.toBe("");
    }
  });

  it("keeps numbers the same across languages (temperatures, days, months)", () => {
    for (const s of SYMPTOMS) {
      const digits = (t: string) => (t.match(/\d+/g) ?? []).sort().join(",");
      for (const language of LANGUAGES) expect(digits(s.label[language]), `${s.key} [${language}]`).toBe(digits(s.label.en));
    }
  });

  it("covers the whole year without gaps", () => {
    PHASES.forEach((p, i) => {
      if (i > 0) expect(p.fromDay).toBe(PHASES[i - 1].toDay + 1);
    });
    expect(PHASES[0].fromDay).toBe(0);
    expect(PHASES.at(-1)?.toDay).toBe(365);
  });
});

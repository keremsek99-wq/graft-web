import { describe, expect, it } from "vitest";
import { PHASES } from "@/content/phases";
import { buildDemoPatients } from "@/lib/data/fixtures";
import { guardAccent, FALLBACK_ACCENT } from "@/lib/branding/contrast";
import { attentionReasons } from "../attention";
import { addDays, diffDays, formatDateTr } from "../dates";
import { dayNumber, growthAtWeek, phaseForDay, symptomsForDay } from "../phase-engine";
import { buildSessions, plannedShotDays, shotStatus, summarizeShots } from "../schedule";

const TODAY = "2026-12-04";

describe("dates", () => {
  it("adds and diffs days in UTC", () => {
    expect(addDays("2026-12-04", 30)).toBe("2027-01-03");
    expect(diffDays("2027-01-03", "2026-12-04")).toBe(30);
  });
  it("formats Turkish dates as GG.AA.YYYY", () => {
    expect(formatDateTr("2026-01-09")).toBe("09.01.2026");
  });
});

describe("phase engine", () => {
  it("covers every day from 0 to 365 without gaps", () => {
    for (let d = 0; d <= 365; d++) {
      const matches = PHASES.filter((p) => d >= p.fromDay && d <= p.toDay);
      expect(matches, `day ${d}`).toHaveLength(1);
    }
  });
  it("maps days to the expected phases", () => {
    expect(phaseForDay(0).key).toBe("first_days");
    expect(phaseForDay(7).key).toBe("washing");
    expect(phaseForDay(21).key).toBe("shedding");
    expect(phaseForDay(100).key).toBe("first_growth");
    expect(phaseForDay(365).key).toBe("final");
  });
  it("clamps the day number to the journey", () => {
    expect(dayNumber("2026-12-10", TODAY)).toBe(0);
    expect(dayNumber("2025-01-01", TODAY)).toBe(365);
  });
  it("always lists red flags, and normal symptoms only in their window", () => {
    expect(symptomsForDay(300).flags.length).toBeGreaterThan(0);
    expect(symptomsForDay(21).normal.map((s) => s.key)).toContain("shedding");
    expect(symptomsForDay(200).normal.map((s) => s.key)).not.toContain("shedding");
  });
  it("draws the shedding dip below the start", () => {
    expect(growthAtWeek(5)).toBeLessThan(growthAtWeek(0));
    expect(growthAtWeek(51)).toBe(1);
  });
});

describe("shot schedule", () => {
  it("plans a baseline, 10 daily, 3 weekly and 11 monthly shots", () => {
    expect(plannedShotDays()).toHaveLength(25);
    expect(plannedShotDays().at(-1)).toBe(365);
  });
  it("marks a shot missed only after the grace window", () => {
    const [, day1] = buildSessions("2026-12-01");
    expect(shotStatus(day1, "2026-12-02")).toBe("due");
    expect(shotStatus(day1, "2026-12-04")).toBe("due");
    expect(shotStatus(day1, "2026-12-05")).toBe("missed");
    expect(shotStatus(day1, "2026-12-01")).toBe("upcoming");
  });
  it("counts consecutive misses since the last shot taken", () => {
    const sessions = buildSessions("2026-11-01").map((s) =>
      s.plannedDay <= 2 ? { ...s, takenAt: s.dueDate } : s,
    );
    const summary = summarizeShots(sessions, "2026-11-10");
    expect(summary.taken).toBe(3);
    expect(summary.consecutiveMissed).toBe(4);
  });
});

describe("demo data", () => {
  const patients = buildDemoPatients(TODAY);
  it("has 24 fictional patients", () => {
    expect(patients).toHaveLength(24);
  });
  it("flags exactly the scripted attention cases", () => {
    const flagged = Object.fromEntries(
      patients.map((p) => [p.id, attentionReasons(p, TODAY)]).filter(([, r]) => r.length > 0),
    );
    expect(flagged).toEqual({
      p04: ["red_flag"],
      p07: ["red_flag"],
      p11: ["missed_shots"],
      p14: ["low_rating"],
      p19: ["missed_shots"],
      p22: ["consent_revoked"],
    });
  });
  it("never shares photos without consent (a)", () => {
    const noConsent = patients.find((p) => p.id === "p08")!;
    expect(noConsent.consents.some((c) => c.kind === "a")).toBe(false);
  });
});

describe("brand guard", () => {
  it("keeps a dark clinic colour as is", () => {
    expect(guardAccent("#1F4E79")).toMatchObject({ color: "#1F4E79", adjusted: false });
  });
  it("darkens a light colour until white text reaches 4.5:1", () => {
    const r = guardAccent("#F2B705");
    expect(r.adjusted).toBe(true);
    expect(r.contrastWithWhite).toBeGreaterThanOrEqual(4.5);
  });
  it("falls back when the colour looks like the safety red", () => {
    expect(guardAccent("#D32F2F")).toMatchObject({ color: FALLBACK_ACCENT, usedFallback: true });
  });
  it("falls back on invalid input", () => {
    expect(guardAccent("blue").usedFallback).toBe(true);
  });
});

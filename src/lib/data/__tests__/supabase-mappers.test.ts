import { describe, expect, it } from "vitest";
import { toClinic, toPatient, type PatientRow } from "../supabase-mappers";

const base: PatientRow = {
  id: "00000000-0000-4000-8000-000000000201",
  clinic_id: "00000000-0000-4000-8000-000000000101",
  first_name: "Ada",
  last_name: null,
  country: "GB",
  language: "en",
  created_at: "2026-11-01T09:00:00Z",
  last_active_at: "2026-12-03T18:00:00Z",
  procedures: [{ op_date: "2026-11-01", technique: "DHI", grafts: null, zones: ["hairline", "crown", "temple"] }],
  photo_sessions: [
    { id: "s2", planned_day: 1, due_date: "2026-11-02", taken_at: null },
    { id: "s1", planned_day: 0, due_date: "2026-11-01", taken_at: "2026-11-01T08:00:00Z" },
  ],
  consents: [{ kind: "a", version: "2026-12-01", language: "en", granted_at: "2026-11-01T08:00:00Z", revoked_at: null }],
  ratings: [{ month: 3, score: 2, note: null, created_at: "2027-02-01T10:00:00Z" }],
  alerts: [{ id: "al1", symptom: "fever", created_at: "2026-11-05T10:00:00Z", resolved_at: null }],
  referrals: [{ code: "abcd2345", referral_events: [{ kind: "click" }, { kind: "click" }, { kind: "signup" }] }],
  engagement_events: [{ kind: "review_link_click" }, { kind: "whatsapp_open" }],
};

describe("Supabase row mapping", () => {
  it("maps a patient with its related rows to the panel model", () => {
    const p = toPatient(base)!;
    expect(p.opDate).toBe("2026-11-01");
    expect(p.lastName).toBe("");
    expect(p.zones).toEqual(["hairline", "crown"]);
    expect(p.sessions.map((s) => s.plannedDay)).toEqual([0, 1]);
    expect(p.sessions[0].takenAt).toBe("2026-11-01T08:00:00Z");
    expect(p.consents[0]).toEqual({ kind: "a", version: "2026-12-01", language: "en", grantedAt: "2026-11-01T08:00:00Z", revokedAt: undefined });
    expect(p.referral).toEqual({ code: "abcd2345", clicks: 2, signups: 1 });
    expect(p.reviewLinkClicks).toBe(1);
  });

  it("leaves out patients who have not entered their procedure yet", () => {
    expect(toPatient({ ...base, procedures: [] })).toBeNull();
  });

  it("uses the latest procedure when there are several", () => {
    const p = toPatient({ ...base, procedures: [...base.procedures, { op_date: "2027-05-01", technique: "FUE", grafts: 2500, zones: [] }] })!;
    expect(p.opDate).toBe("2027-05-01");
    expect(p.grafts).toBe(2500);
  });

  it("derives clinic initials and optional links", () => {
    const c = toClinic({
      id: "c1",
      name: "Işık Saç Kliniği",
      slug: "isik",
      join_code: "ISK123",
      primary_color: "#1F4E79",
      whatsapp: null,
      review_google_url: "https://g.page/r/x",
      review_trustpilot_url: null,
      default_language: "en",
    });
    expect(c.initials).toBe("IS");
    expect(c.whatsapp).toBe("");
    expect(c.reviewLinks).toEqual({ google: "https://g.page/r/x", trustpilot: undefined });
    expect(c.logoUrl).toBeUndefined();
  });

  it("turns the stored logo path into its public URL", () => {
    const c = toClinic({
      id: "c1",
      name: "Clinic",
      slug: "c",
      join_code: "CLN123",
      primary_color: "#1F4E79",
      whatsapp: null,
      review_google_url: null,
      review_trustpilot_url: null,
      default_language: "en",
      logo_path: "c1/logo-abc.png",
    });
    expect(c.logoUrl).toMatch(/\/storage\/v1\/object\/public\/clinic-assets\/c1\/logo-abc\.png$/);
  });
});

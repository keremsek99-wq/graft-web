/**
 * Row level security tests. Runs the real migrations in PGlite (Postgres in
 * WASM) on top of a small Supabase shim, then acts as each kind of user.
 * Every test runs inside a transaction that is rolled back afterwards.
 */
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

const dir = (p: string) => fileURLToPath(new URL(p, import.meta.url));

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const U = { ownerA: id(1), coordA: id(2), ownerB: id(3), patA: id(4), patB: id(5), patC: id(6), fresh: id(7), fresh2: id(8) };
const C = { a: id(101), b: id(102) };
const P = { a: id(201), b: id(202), c: id(203) };
const PROC_A = id(301);
const SESSION_A = id(401);
const HASH = "a".repeat(64);

type Row = Record<string, unknown>;
let db: PGlite;

/** Run one statement as a user (null = anonymous visitor). Errors roll back only this statement. */
async function as(user: string | null, sql: string, params: unknown[] = []): Promise<Row[]> {
  await db.exec("savepoint q");
  try {
    const claims = user ? JSON.stringify({ sub: user, role: "authenticated" }) : "";
    await db.query(`select set_config('request.jwt.claims', $1, true)`, [claims]);
    await db.exec(user ? "set local role authenticated" : "set local role anon");
    const res = await db.query<Row>(sql, params);
    await db.exec("reset role");
    await db.query(`select set_config('request.jwt.claims', '', true)`);
    await db.exec("release savepoint q");
    return res.rows;
  } catch (e) {
    await db.exec("rollback to savepoint q; release savepoint q");
    throw e;
  }
}

/** Run as the database owner (bypasses RLS), for test setup and checks. */
async function sys(sql: string, params: unknown[] = []): Promise<Row[]> {
  return (await db.query<Row>(sql, params)).rows;
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(readFileSync(dir("./supabase-shim.sql"), "utf8"));
  const migrations = readdirSync(dir("../migrations")).filter((f) => f.endsWith(".sql")).sort();
  for (const f of migrations) await db.exec(readFileSync(dir(`../migrations/${f}`), "utf8"));

  await db.exec(`
    insert into auth.users (id, email) values
      ('${U.ownerA}', 'owner-a@example.test'), ('${U.coordA}', 'coord-a@example.test'), ('${U.ownerB}', 'owner-b@example.test'),
      ('${U.patA}', 'pat-a@example.test'), ('${U.patB}', 'pat-b@example.test'), ('${U.patC}', 'pat-c@example.test'),
      ('${U.fresh}', 'fresh@example.test'), ('${U.fresh2}', 'fresh2@example.test');
    insert into public.clinics (id, name, slug, join_code) values
      ('${C.a}', 'Clinic A', 'clinic-a', 'ABC123'), ('${C.b}', 'Clinic B', 'clinic-b', 'XYZ789');
    insert into public.clinic_staff (clinic_id, user_id, role) values
      ('${C.a}', '${U.ownerA}', 'owner'), ('${C.a}', '${U.coordA}', 'coordinator'), ('${C.b}', '${U.ownerB}', 'owner');
    insert into public.patients (id, clinic_id, user_id, first_name) values
      ('${P.a}', '${C.a}', '${U.patA}', 'Ada'), ('${P.b}', '${C.a}', '${U.patB}', 'Ben'), ('${P.c}', '${C.b}', '${U.patC}', 'Cem');
    insert into public.procedures (id, patient_id, op_date, technique) values ('${PROC_A}', '${P.a}', '2026-11-01', 'FUE');
    insert into public.photo_sessions (id, patient_id, procedure_id, planned_day, due_date) values ('${SESSION_A}', '${P.a}', '${PROC_A}', 0, '2026-11-01');
    insert into public.consents (patient_id, kind, version, language, text_sha256) values ('${P.a}', 'a', '2026-12-01', 'en', '${HASH}');
    insert into public.invites (clinic_id, token, first_name) values ('${C.a}', 'valid-token', 'Dan');
    insert into public.invites (clinic_id, token, expires_at) values ('${C.a}', 'old-token', now() - interval '1 day');
  `);
});

afterAll(async () => {
  await db.close();
});

beforeEach(async () => {
  await db.exec("begin");
});

afterEach(async () => {
  await db.exec("rollback");
});

const ids = (rows: Row[]) => rows.map((r) => r.id);

describe("tenant isolation", () => {
  it("a patient sees only their own patient row", async () => {
    expect(ids(await as(U.patA, "select id from patients order by id"))).toEqual([P.a]);
  });

  it("clinic staff see their own clinic's patients and no other", async () => {
    expect(ids(await as(U.coordA, "select id from patients order by id"))).toEqual([P.a, P.b]);
    expect(ids(await as(U.ownerB, "select id from patients order by id"))).toEqual([P.c]);
  });

  it("a patient reads their own clinic's settings, not another clinic's", async () => {
    expect(ids(await as(U.patA, "select id from clinics"))).toEqual([C.a]);
  });

  it("an anonymous visitor reads nothing", async () => {
    await expect(as(null, "select * from patients")).rejects.toThrow(/permission denied/);
    await expect(as(null, "select * from clinics")).rejects.toThrow(/permission denied/);
    await expect(as(null, "select * from photos")).rejects.toThrow(/permission denied/);
  });

  it("a user who is neither staff nor patient sees nothing", async () => {
    expect(await as(U.fresh, "select id from patients")).toEqual([]);
    expect(await as(U.fresh, "select id from clinics")).toEqual([]);
  });

  it("a patient cannot move themselves to another clinic", async () => {
    await expect(as(U.patA, `update patients set clinic_id = '${C.b}' where id = '${P.a}'`)).rejects.toThrow(/permission denied/);
  });
});

describe("photos and consent (a)", () => {
  const insertPhoto = (user: string, patient: string, path: string, clinic = C.a) =>
    as(user, `insert into photos (patient_id, clinic_id, session_id, angle, storage_path, taken_at)
              values ($1, $2, $3, 'front', $4, now()) returning clinic_id`, [patient, clinic, SESSION_A, path]);

  it("rejects a photo row when the patient has not given consent (a)", async () => {
    await sys(`insert into procedures (id, patient_id, op_date, technique) values ('${id(302)}', '${P.b}', '2026-11-02', 'DHI')`);
    await sys(`insert into photo_sessions (id, patient_id, procedure_id, planned_day, due_date) values ('${id(402)}', '${P.b}', '${id(302)}', 0, '2026-11-02')`);
    await expect(
      as(U.patB, `insert into photos (patient_id, session_id, angle, storage_path, taken_at) values ($1, $2, 'front', $3, now())`,
        [P.b, id(402), `${C.a}/${P.b}/x.jpg`]),
    ).rejects.toThrow(/row-level security/);
  });

  it("accepts it with consent (a) and takes the clinic from the patient, not the client", async () => {
    const rows = await insertPhoto(U.patA, P.a, `${C.a}/${P.a}/x.jpg`, C.b);
    expect(rows[0].clinic_id).toBe(C.a);
  });

  it("rejects a storage path outside the patient's own folder", async () => {
    await expect(insertPhoto(U.patA, P.a, `${C.a}/${P.b}/x.jpg`)).rejects.toThrow(/row-level security/);
  });

  it("a patient cannot add a photo for someone else", async () => {
    await expect(insertPhoto(U.patA, P.b, `${C.a}/${P.b}/x.jpg`)).rejects.toThrow(/row-level security/);
  });

  it("staff see photos only while consent (a) is active", async () => {
    await sys(`insert into photos (patient_id, session_id, angle, storage_path, taken_at) values ('${P.a}', '${SESSION_A}', 'crown', '${C.a}/${P.a}/c.jpg', now())`);
    expect(await as(U.coordA, "select id from photos")).toHaveLength(1);
    expect(await as(U.ownerB, "select id from photos")).toHaveLength(0);
    await as(U.patA, `update consents set revoked_at = now() where kind = 'a'`);
    expect(await as(U.coordA, "select id from photos")).toHaveLength(0);
    expect(await as(U.patA, "select id from photos")).toHaveLength(1);
  });
});

describe("consents", () => {
  it("records server time, whatever the client sends", async () => {
    const rows = await as(U.patA, `insert into consents (patient_id, kind, version, language, text_sha256, granted_at)
      values ($1, 'c', '2026-12-01', 'en', $2, '2000-01-01') returning granted_at`, [P.a, HASH]);
    expect(new Date(rows[0].granted_at as string).getUTCFullYear()).toBeGreaterThan(2020);
  });

  it("cannot be edited, only revoked, and only once", async () => {
    await expect(as(U.patA, `update consents set version = '2027-01-01' where kind = 'a'`)).rejects.toThrow(/permission denied/);
    const revoked = await as(U.patA, `update consents set revoked_at = now() where kind = 'a' returning revoked_at`);
    expect(revoked[0].revoked_at).not.toBeNull();
    await expect(as(U.patA, `update consents set revoked_at = now() where kind = 'a'`)).rejects.toThrow(/already revoked/);
  });

  it("allows one active consent of each kind", async () => {
    await expect(
      as(U.patA, `insert into consents (patient_id, kind, version, language, text_sha256) values ($1, 'a', '2026-12-02', 'en', $2)`, [P.a, HASH]),
    ).rejects.toThrow(/duplicate key/);
  });

  it("staff cannot grant or revoke for a patient", async () => {
    await expect(
      as(U.coordA, `insert into consents (patient_id, kind, version, language, text_sha256) values ($1, 'b_face', '2026-12-01', 'en', $2)`, [P.b, HASH]),
    ).rejects.toThrow(/row-level security/);
    const rows = await as(U.coordA, `update consents set revoked_at = now() where kind = 'a' returning id`);
    expect(rows).toEqual([]);
  });

  it("is written to the audit log, which only the owner can read", async () => {
    await as(U.patA, `update consents set revoked_at = now() where kind = 'a'`);
    const owner = await as(U.ownerA, `select action from audit_log where action like 'consent.%' order by id`);
    expect(owner.map((r) => r.action)).toEqual(["consent.granted", "consent.revoked"]);
    expect(await as(U.coordA, "select id from audit_log")).toEqual([]);
    expect(await as(U.ownerB, "select id from audit_log where action like 'consent.%'")).toEqual([]);
  });
});

describe("clinic settings", () => {
  it("the owner can change branding", async () => {
    const rows = await as(U.ownerA, `update clinics set primary_color = '#1F4E79' where id = $1 returning primary_color`, [C.a]);
    expect(rows[0].primary_color).toBe("#1F4E79");
  });

  it("a coordinator cannot", async () => {
    expect(await as(U.coordA, `update clinics set primary_color = '#000000' where id = $1 returning id`, [C.a])).toEqual([]);
  });

  it("nobody in the panel can change the billing status or join code", async () => {
    await expect(as(U.ownerA, `update clinics set status = 'active' where id = $1`, [C.a])).rejects.toThrow(/permission denied/);
    await expect(as(U.ownerA, `update clinics set join_code = 'AAAAAA' where id = $1`, [C.a])).rejects.toThrow(/permission denied/);
  });

  it("an owner cannot remove themselves", async () => {
    expect(await as(U.ownerA, `delete from clinic_staff where user_id = $1 returning user_id`, [U.ownerA])).toEqual([]);
  });
});

describe("sign-up", () => {
  it("an invite creates the patient in the inviting clinic, once", async () => {
    const [{ redeem_invite: pid }] = await as(U.fresh, `select redeem_invite('valid-token')`);
    const [patient] = await sys(`select clinic_id, first_name from patients where id = $1`, [pid]);
    expect(patient).toEqual({ clinic_id: C.a, first_name: "Dan" });
    await expect(as(U.fresh2, `select redeem_invite('valid-token')`)).rejects.toThrow(/invite_invalid/);
  });

  it("rejects an expired invite", async () => {
    await expect(as(U.fresh, `select redeem_invite('old-token')`)).rejects.toThrow(/invite_invalid/);
  });

  it("rejects someone who is already a patient", async () => {
    await expect(as(U.patA, `select redeem_invite('valid-token')`)).rejects.toThrow(/already_registered/);
  });

  it("a clinic code works in any case, a wrong one does not", async () => {
    const [{ join_clinic: pid }] = await as(U.fresh, `select join_clinic(' xyz789 ', 'Eda')`);
    expect((await sys(`select clinic_id from patients where id = $1`, [pid]))[0].clinic_id).toBe(C.b);
    await expect(as(U.fresh2, `select join_clinic('NOPE00', 'Fay')`)).rejects.toThrow(/code_invalid/);
  });

  it("anonymous visitors cannot sign up", async () => {
    await expect(as(null, `select redeem_invite('valid-token')`)).rejects.toThrow(/permission denied/);
  });

  it("staff create invites for their own clinic only", async () => {
    const rows = await as(U.coordA, `insert into invites (clinic_id, first_name) values ($1, 'Gul') returning created_by, length(token) as len`, [C.a]);
    expect(rows[0]).toEqual({ created_by: U.coordA, len: 64 });
    await expect(as(U.coordA, `insert into invites (clinic_id) values ($1)`, [C.b])).rejects.toThrow(/row-level security/);
  });
});

describe("referrals", () => {
  it("tracks clicks and sign-ups for the referring clinic only, with no reward", async () => {
    const [{ my_referral_code: code }] = await as(U.patA, `select my_referral_code()`);
    expect(code).toMatch(/^[a-z0-9]{8}$/);
    expect((await as(U.patA, `select my_referral_code()`))[0].my_referral_code).toBe(code);
    await as(null, `select track_referral_click($1)`, [code]);
    await as(null, `select track_referral_click('unknown1')`);
    await as(U.fresh, `select join_clinic('ABC123', 'Hal', null, $1)`, [code]);
    const events = await as(U.coordA, `select kind from referral_events order by id`);
    expect(events.map((r) => r.kind)).toEqual(["click", "signup"]);
    expect(await as(U.ownerB, `select id from referral_events`)).toEqual([]);
  });
});

describe("referral landing", () => {
  it("shows an anonymous visitor the clinic card and counts the click", async () => {
    const [{ my_referral_code: code }] = await as(U.patA, `select my_referral_code()`);
    const [{ follow_referral: card }] = await as(null, `select follow_referral($1)`, [String(code).toUpperCase()]);
    expect(card).toEqual({ name: "Clinic A", whatsapp: null, primary_color: "#2F4B3C", logo_path: null, default_language: "en" });
    expect(await as(U.coordA, `select kind from referral_events`)).toEqual([{ kind: "click" }]);
  });

  it("returns nothing for an unknown code or a paused clinic", async () => {
    expect((await as(null, `select follow_referral('nope1234')`))[0].follow_referral).toBeNull();
    const [{ my_referral_code: code }] = await as(U.patA, `select my_referral_code()`);
    await sys(`update clinics set status = 'paused' where id = $1`, [C.a]);
    expect((await as(null, `select follow_referral($1)`, [code]))[0].follow_referral).toBeNull();
  });
});

describe("content overrides", () => {
  it("staff edit them, their clinic's patients read them, others see nothing", async () => {
    const rows = await as(U.coordA, `insert into content_overrides (clinic_id, content_key, language, body)
      values ($1, 'phase.shedding.do', 'en', 'Keep washing as shown.') returning updated_by`, [C.a]);
    expect(rows[0].updated_by).toBe(U.coordA);
    expect(await as(U.patA, `select body from content_overrides`)).toHaveLength(1);
    expect(await as(U.patC, `select body from content_overrides`)).toHaveLength(0);
    await expect(
      as(U.patA, `insert into content_overrides (clinic_id, content_key, language, body) values ($1, 'phase.shedding.do', 'de', 'x')`, [C.a]),
    ).rejects.toThrow(/row-level security/);
  });
});

describe("ratings and alerts", () => {
  it("a rating is one per milestone month and cannot be changed afterwards", async () => {
    await as(U.patA, `insert into ratings (patient_id, month, score) values ($1, 3, 2)`, [P.a]);
    await expect(as(U.patA, `insert into ratings (patient_id, month, score) values ($1, 3, 5)`, [P.a])).rejects.toThrow(/duplicate key/);
    await expect(as(U.patA, `insert into ratings (patient_id, month, score) values ($1, 4, 5)`, [P.a])).rejects.toThrow(/check constraint/);
    await expect(as(U.patA, `update ratings set score = 5`)).rejects.toThrow(/permission denied/);
    expect(await as(U.coordA, `select score from ratings`)).toEqual([{ score: 2 }]);
  });

  it("staff resolve a red flag and the resolver is recorded", async () => {
    await as(U.patA, `insert into alerts (patient_id, symptom) values ($1, 'fever')`, [P.a]);
    const rows = await as(U.coordA, `update alerts set resolved_at = now() returning resolved_by`);
    expect(rows[0].resolved_by).toBe(U.coordA);
    expect(await as(U.ownerB, `update alerts set resolved_at = now() returning id`)).toEqual([]);
  });
});

describe("storage", () => {
  const upload = (user: string, bucket: string, name: string) =>
    as(user, `insert into storage.objects (bucket_id, name) values ($1, $2) returning name`, [bucket, name]);

  it("a patient uploads into their own folder only, and only with consent (a)", async () => {
    expect(await upload(U.patA, "patient-photos", `${C.a}/${P.a}/1.jpg`)).toHaveLength(1);
    await expect(upload(U.patA, "patient-photos", `${C.a}/${P.b}/1.jpg`)).rejects.toThrow(/row-level security/);
    await expect(upload(U.patB, "patient-photos", `${C.a}/${P.b}/1.jpg`)).rejects.toThrow(/row-level security/);
  });

  it("staff of the clinic read consented photos; other clinics read none", async () => {
    await sys(`insert into storage.objects (bucket_id, name) values ('patient-photos', '${C.a}/${P.a}/1.jpg'), ('patient-photos', 'not-a-uuid/x/y.jpg')`);
    expect(await as(U.coordA, `select name from storage.objects`)).toEqual([{ name: `${C.a}/${P.a}/1.jpg` }]);
    expect(await as(U.ownerB, `select name from storage.objects`)).toEqual([]);
    expect(await as(U.patB, `select name from storage.objects`)).toEqual([]);
  });

  it("only the owner uploads the clinic logo", async () => {
    expect(await upload(U.ownerA, "clinic-assets", `${C.a}/logo.png`)).toHaveLength(1);
    await expect(upload(U.coordA, "clinic-assets", `${C.a}/logo2.png`)).rejects.toThrow(/row-level security/);
    await expect(upload(U.ownerB, "clinic-assets", `${C.a}/logo3.png`)).rejects.toThrow(/row-level security/);
  });
});

describe("account deletion", () => {
  it("removes the patient's personal data and keeps only anonymous counts", async () => {
    await as(U.patA, `insert into engagement_events (patient_id, kind) values ($1, 'review_link_click')`, [P.a]);
    await as(U.patA, `select my_referral_code()`);
    await sys(`delete from auth.users where id = $1`, [U.patA]);
    for (const table of ["patients", "procedures", "photo_sessions", "photos", "consents", "ratings", "alerts"]) {
      const col = table === "patients" ? "id" : "patient_id";
      expect(await sys(`select 1 from ${table} where ${col} = $1`, [P.a]), table).toEqual([]);
    }
    expect(await sys(`select patient_id, clinic_id from engagement_events`)).toEqual([{ patient_id: null, clinic_id: C.a }]);
    expect(await sys(`select patient_id from referrals`)).toEqual([{ patient_id: null }]);
    expect((await sys(`select action from audit_log where action = 'patient.deleted'`)).length).toBe(1);
  });
});

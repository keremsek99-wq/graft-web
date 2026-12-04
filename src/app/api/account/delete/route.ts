import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

const BUCKET = "patient-photos";

/**
 * In-app account deletion for patients (App Store guideline 5.1.1(v)).
 * The app sends its access token. We remove the patient's photo files, then delete
 * the auth user; the database cascades every personal row and keeps only anonymous
 * counts. Staff accounts are not deleted here.
 */
export async function POST(request: NextRequest) {
  const admin = supabaseAdmin();
  if (!admin) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  const user = auth?.user;
  if (authError || !user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { count: staffRows } = await admin.from("clinic_staff").select("user_id", { count: "exact", head: true }).eq("user_id", user.id);
  if (staffRows) return NextResponse.json({ error: "staff_account" }, { status: 403 });

  const { data: patient, error: patientError } = await admin
    .from("patients")
    .select("id, clinic_id")
    .eq("user_id", user.id)
    .maybeSingle<{ id: string; clinic_id: string }>();
  if (patientError) return NextResponse.json({ error: "lookup_failed" }, { status: 500 });

  if (patient) {
    const prefix = `${patient.clinic_id}/${patient.id}`;
    for (let round = 0; round < 50; round++) {
      const { data: files, error: listError } = await admin.storage.from(BUCKET).list(prefix, { limit: 1000 });
      if (listError) return NextResponse.json({ error: "storage_failed" }, { status: 500 });
      if (!files || files.length === 0) break;
      const { error: removeError } = await admin.storage.from(BUCKET).remove(files.map((f) => `${prefix}/${f.name}`));
      if (removeError) return NextResponse.json({ error: "storage_failed" }, { status: 500 });
    }
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) return NextResponse.json({ error: "delete_failed" }, { status: 500 });
  return new NextResponse(null, { status: 204 });
}

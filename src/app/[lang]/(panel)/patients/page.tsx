import type { Metadata } from "next";
import { PatientTable } from "@/components/panel/PatientTable";
import { getRepository } from "@/lib/data/repository";
import { toRow } from "@/lib/domain/patient-view";
import { fmt } from "@/lib/i18n";
import { getDictionary } from "../../i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.patients.title };
}

export default async function PatientsPage() {
  const { locale, t } = await getDictionary();
  const repo = getRepository();
  const patients = await repo.listPatients();
  const today = await repo.today();
  const rows = patients
    .map((p) => toRow(p, today, locale))
    .sort((a, b) => b.reasons.length - a.reasons.length || a.day - b.day);
  const attention = rows.filter((r) => r.reasons.length > 0).length;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-4xl font-medium">{t.patients.title}</h1>
        <p className="text-ink-2">{fmt(t.patients.subtitle, { count: rows.length, attention })}</p>
      </header>
      <PatientTable
        rows={rows}
        locale={locale}
        labels={{
          ...t.patients,
          attention: t.attention,
          consentShort: t.consentShort,
          consentKinds: t.consentKinds,
          day: t.common.day,
        }}
      />
    </div>
  );
}

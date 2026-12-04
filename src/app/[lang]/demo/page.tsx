import type { Metadata } from "next";
import { DemoShell } from "@/components/demo/DemoShell";
import { getDemoRepository } from "@/lib/data/repository";
import { guardAccent } from "@/lib/branding/contrast";
import { getDictionary } from "../i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.demo.title };
}

export default async function DemoPage() {
  const { locale, t } = await getDictionary();
  const clinic = await getDemoRepository().getClinic();
  return (
    <main className="min-h-screen px-4 py-8 sm:px-8 lg:py-6">
      <DemoShell
        clinic={{ name: clinic.name, initials: clinic.initials, color: guardAccent(clinic.primaryColor).color }}
        locale={locale}
        labels={t.demo}
        panelHref={`/${locale}/patients`}
      />
    </main>
  );
}

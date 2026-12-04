import type { Metadata } from "next";
import { BrandEditor } from "@/components/panel/BrandEditor";
import { getRepository } from "@/lib/data/repository";
import { removeLogo, saveBrand, uploadLogo } from "../actions";
import { getDictionary } from "../../i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.brand.title };
}

export default async function BrandPage() {
  const { locale, t } = await getDictionary();
  const repo = getRepository();
  const clinic = await repo.getClinic();
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <header className="flex max-w-2xl flex-col gap-1">
        <h1 className="font-serif text-4xl font-medium">{t.brand.title}</h1>
        <p className="text-ink-2">{t.brand.lead}</p>
      </header>
      <BrandEditor clinic={clinic} locale={locale} labels={{ ...t.brand, save: t.common.save }} save={repo.mode === "live" ? saveBrand : undefined}
        uploadLogo={repo.mode === "live" ? uploadLogo : undefined}
        removeLogo={repo.mode === "live" ? removeLogo : undefined}
      />
    </div>
  );
}

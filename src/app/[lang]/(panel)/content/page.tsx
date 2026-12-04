import type { Metadata } from "next";
import { ContentEditor } from "@/components/panel/ContentEditor";
import { getRepository } from "@/lib/data/repository";
import { saveContent } from "../actions";
import { getDictionary } from "../../i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.content.title };
}

export default async function ContentPage() {
  const { locale, t } = await getDictionary();
  const repo = getRepository();
  const live = repo.mode === "live";
  const overrides = live ? await repo.listContentOverrides() : undefined;
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <header className="flex max-w-2xl flex-col gap-1">
        <h1 className="font-serif text-4xl font-medium">{t.content.title}</h1>
        <p className="text-ink-2">{t.content.lead}</p>
      </header>
      <ContentEditor
        locale={locale}
        labels={{ ...t.content, reviewDraft: t.common.reviewDraft }}
        initialOverrides={overrides}
        save={live ? saveContent : undefined}
      />
    </div>
  );
}

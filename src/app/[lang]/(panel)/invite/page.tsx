import type { Metadata } from "next";
import { InviteBuilder } from "@/components/panel/InviteBuilder";
import { getRepository } from "@/lib/data/repository";
import { createInvite } from "../actions";
import { getDictionary } from "../../i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.invite.title };
}

export default async function InvitePage() {
  const { t } = await getDictionary();
  const repo = getRepository();
  const clinic = await repo.getClinic();
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <header className="flex max-w-2xl flex-col gap-1">
        <h1 className="font-serif text-4xl font-medium">{t.invite.title}</h1>
        <p className="text-ink-2">{t.invite.lead}</p>
      </header>
      <InviteBuilder
        clinicName={clinic.name}
        clinicCode={clinic.joinCode}
        domain={clinic.inviteDomain}
        defaultLanguage={clinic.defaultLanguage}
        createInvite={repo.mode === "live" ? createInvite : undefined}
        labels={{ ...t.invite, copy: t.common.copy, copied: t.common.copied }}
      />
    </div>
  );
}

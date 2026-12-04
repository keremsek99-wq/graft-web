import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import type { Dictionary } from "@/lib/i18n";
import { getDictionary } from "../../i18n";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Shown when an invite link is opened without the app. The token is not looked up
 * here, so the page reveals nothing about the clinic or the patient.
 */
export default async function InviteLandingPage({ params }: PageProps<"/[lang]/i/[token]">) {
  const { t } = await getDictionary();
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper-2 px-5 py-12">
      <div className="flex w-full max-w-md flex-col gap-5 rounded-3xl border border-line bg-paper p-8">
        <Logo size={26} />
        <h1 className="font-serif text-3xl font-medium">{t.publicPages.inviteTitle}</h1>
        <p className="text-ink-2">{t.publicPages.inviteBody}</p>
        <Suspense fallback={<div className="h-12 rounded-xl bg-line/40" />}>
          <OpenButton params={params} t={t.publicPages} />
        </Suspense>
        <p className="text-sm text-ink-2">{t.publicPages.invitePilot}</p>
        <p className="text-sm text-ink-2">{t.publicPages.inviteCodeHint}</p>
      </div>
    </main>
  );
}

async function OpenButton({ params, t }: { params: PageProps<"/[lang]/i/[token]">["params"]; t: Dictionary["publicPages"] }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) return <p className="font-semibold text-flag">{t.linkInvalid}</p>;
  return (
    <a href={`graft://invite/${token}`} className="rounded-xl bg-ink px-4 py-3 text-center font-semibold text-paper">
      {t.inviteOpen}
    </a>
  );
}

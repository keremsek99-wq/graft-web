import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Logo } from "@/components/brand/Logo";
import { guardAccent } from "@/lib/branding/contrast";
import type { PublicPagesText } from "@/content/public-pages";
import { fmt } from "@/lib/i18n";
import { supabaseAnon } from "@/lib/supabase/admin";
import { clinicAssetUrl } from "@/lib/supabase/config";
import { getPublicText } from "../../i18n";

/** Link previews (WhatsApp, iMessage) show this description, so it follows the page language. */
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getPublicText();
  return { description: t.referralBody, robots: { index: false, follow: false } };
}

type Card = { name: string; whatsapp: string | null; primary_color: string; logo_path: string | null };

/** Public page behind a patient's referral link. Counts the visit; shows the clinic and a WhatsApp button, nothing else. */
export default async function ReferralPage({ params }: PageProps<"/[lang]/r/[code]">) {
  const { t } = await getPublicText();
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper-2 px-5 py-12">
      <div className="flex w-full max-w-md flex-col gap-6 rounded-3xl border border-line bg-paper p-8">
        <Logo size={26} />
        <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-line/40" />}>
          <ReferralCard params={params} t={t} />
        </Suspense>
      </div>
    </main>
  );
}

async function ReferralCard({ params, t }: { params: PageProps<"/[lang]/r/[code]">["params"]; t: PublicPagesText }) {
  const { code } = await params;
  await connection();
  const client = supabaseAnon();
  const card = client && /^[a-z0-9]{8}$/.test(code) ? ((await client.rpc("follow_referral", { p_code: code })).data as Card | null) : null;
  if (!card) return <p className="text-ink-2">{t.linkInvalid}</p>;

  const accent = guardAccent(card.primary_color).color;
  const phone = card.whatsapp?.replace(/\D/g, "");
  const text = encodeURIComponent(fmt(t.referralPrefill, { code }));
  return (
    <div className="flex flex-col gap-4">
      {card.logo_path ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={clinicAssetUrl(card.logo_path)} alt={card.name} className="size-14 rounded-xl border border-line bg-surface object-contain p-1" />
      ) : null}
      <h1 className="font-serif text-3xl font-medium">{fmt(t.referralTitle, { clinic: card.name })}</h1>
      <p className="text-ink-2">{t.referralBody}</p>
      {phone ? (
        <a
          href={`https://wa.me/${phone}?text=${text}`}
          className="rounded-xl px-4 py-3 text-center font-semibold text-white"
          style={{ backgroundColor: accent }}
          rel="noreferrer"
        >
          {t.referralWhatsapp}
        </a>
      ) : null}
      <p className="text-xs text-ink-2">{t.referralNoReward}</p>
    </div>
  );
}

import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { ClinicBadge } from "@/components/panel/ClinicBadge";
import { LanguageSwitch } from "@/components/panel/LanguageSwitch";
import { NavLinks } from "@/components/panel/NavLinks";
import { getRepository } from "@/lib/data/repository";
import { NoClinicAccessError } from "@/lib/data/supabase-repository";
import { formatDate } from "@/lib/domain/dates";
import { fmt, type Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/domain/types";
import { signOut } from "../login/actions";
import { getDictionary } from "../i18n";

export default async function PanelLayout({ children }: LayoutProps<"/[lang]">) {
  const { locale, t } = await getDictionary();
  const live = getRepository().mode === "live";

  const items = [
    { href: `/${locale}/patients`, label: t.nav.patients, icon: "patients" as const },
    { href: `/${locale}/invite`, label: t.nav.invite, icon: "invite" as const },
    { href: `/${locale}/brand`, label: t.nav.brand, icon: "brand" as const },
    { href: `/${locale}/content`, label: t.nav.content, icon: "content" as const },
    { href: `/${locale}/reports`, label: t.nav.reports, icon: "reports" as const },
  ];

  return (
    <div className="flex min-h-screen flex-wrap">
      <aside className="flex w-full flex-col gap-6 border-b border-line bg-paper-2 px-5 py-5 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:flex-none lg:border-r lg:border-b-0 lg:px-6 lg:py-8">
        <div className="flex items-center justify-between gap-3">
          <Link href={`/${locale}`} aria-label="GRAFT">
            <Logo size={26} />
          </Link>
          <div className="lg:hidden">
            <LanguageSwitch label={t.nav.language} />
          </div>
        </div>
        <Suspense fallback={<div className="h-[58px] rounded-2xl border border-line bg-surface" />}>
          <ClinicSlot />
        </Suspense>
        <NavLinks items={items} demoHref={`/${locale}/demo`} demoLabel={t.nav.demoApp} />
        <div className="mt-auto hidden flex-col gap-4 lg:flex">
          <LanguageSwitch label={t.nav.language} />
          {live ? (
            <SignOut locale={locale} label={t.auth.signOut} />
          ) : (
            <Suspense>
              <DemoNote locale={locale} t={t} />
            </Suspense>
          )}
        </div>
      </aside>
      <main className="min-w-0 flex-[999_1_560px] px-5 py-8 sm:px-8 lg:px-12 lg:py-10">{children}</main>
    </div>
  );
}

async function ClinicSlot() {
  const { t } = await getDictionary();
  const clinic = await getRepository()
    .getClinic()
    .catch((e: unknown) => {
      if (e instanceof NoClinicAccessError) return null;
      throw e;
    });
  if (!clinic) return <p className="text-sm text-flag">{t.auth.noAccess}</p>;
  return <ClinicBadge clinic={clinic} />;
}

async function DemoNote({ locale, t }: { locale: Locale; t: Dictionary }) {
  const today = await getRepository().today();
  return <p className="text-xs leading-relaxed text-ink-2">{fmt(t.common.demoNote, { date: formatDate(today, locale) })}</p>;
}

function SignOut({ locale, label }: { locale: Locale; label: string }) {
  return (
    <form action={signOut}>
      <input type="hidden" name="lang" value={locale} />
      <button type="submit" className="text-sm font-semibold text-ink-2 underline">
        {label}
      </button>
    </form>
  );
}

import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { ClinicBadge } from "@/components/panel/ClinicBadge";
import { LanguageSwitch } from "@/components/panel/LanguageSwitch";
import { NavLinks } from "@/components/panel/NavLinks";
import { getRepository } from "@/lib/data/repository";
import { formatDate } from "@/lib/domain/dates";
import { fmt } from "@/lib/i18n";
import { getDictionary } from "../i18n";

export default async function PanelLayout({ children }: LayoutProps<"/[lang]">) {
  const { locale, t } = await getDictionary();
  const repo = getRepository();
  const clinic = await repo.getClinic();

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
        <ClinicBadge clinic={clinic} />
        <NavLinks items={items} demoHref={`/${locale}/demo`} demoLabel={t.nav.demoApp} />
        <div className="mt-auto hidden flex-col gap-4 lg:flex">
          <LanguageSwitch label={t.nav.language} />
          <p className="text-xs leading-relaxed text-ink-2">{fmt(t.common.demoNote, { date: formatDate(repo.today(), locale) })}</p>
        </div>
      </aside>
      <main className="min-w-0 flex-[999_1_560px] px-5 py-8 sm:px-8 lg:px-12 lg:py-10">{children}</main>
    </div>
  );
}

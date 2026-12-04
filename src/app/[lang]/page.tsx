import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { LanguageSwitch } from "@/components/panel/LanguageSwitch";
import { getDemoRepository } from "@/lib/data/repository";
import { formatDate } from "@/lib/domain/dates";
import { fmt } from "@/lib/i18n";
import { getDictionary } from "./i18n";

export default async function Landing() {
  const { locale, t } = await getDictionary();
  const today = await getDemoRepository().today();

  const cards = [
    { href: `/${locale}/patients`, title: t.landing.panelTitle, desc: t.landing.panelDesc },
    { href: `/${locale}/demo`, title: t.landing.demoTitle, desc: t.landing.demoDesc },
  ];

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-12 px-6 py-10 sm:px-10 sm:py-16">
      <header className="flex items-center justify-between gap-4">
        <Logo size={30} />
        <LanguageSwitch label={t.nav.language} />
      </header>

      <section className="flex max-w-3xl flex-col gap-5">
        <p className="text-[13px] tracking-[0.12em] text-ink-2 uppercase">{t.landing.eyebrow}</p>
        <h1 className="font-serif text-4xl leading-[1.1] font-medium sm:text-6xl">{t.landing.title}</h1>
        <p className="text-lg leading-relaxed text-ink-2">{t.landing.lead}</p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="group flex flex-col gap-3 rounded-3xl border border-line bg-surface p-7 transition-colors hover:border-ink"
          >
            <span className="font-serif text-2xl font-medium">{c.title}</span>
            <span className="leading-relaxed text-ink-2">{c.desc}</span>
            <span className="mt-2 text-sm font-semibold">{t.landing.open} →</span>
          </Link>
        ))}
      </section>

      <p className="mt-auto text-sm text-ink-2">{fmt(t.common.demoNote, { date: formatDate(today, locale) })}</p>
    </main>
  );
}

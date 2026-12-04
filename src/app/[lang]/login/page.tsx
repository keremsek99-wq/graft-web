import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { LoginForm } from "@/components/panel/LoginForm";
import { IS_LIVE } from "@/lib/supabase/config";
import { getDictionary } from "../i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.auth.title, robots: { index: false } };
}

export default async function LoginPage({ searchParams }: PageProps<"/[lang]/login">) {
  const { locale, t } = await getDictionary();
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper-2 px-5 py-12">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-3xl border border-line bg-paper p-8">
        <Link href={`/${locale}`} aria-label="GRAFT">
          <Logo size={28} />
        </Link>
        <header className="flex flex-col gap-2">
          <h1 className="font-serif text-3xl font-medium">{t.auth.title}</h1>
          <p className="text-sm text-ink-2">{t.auth.intro}</p>
        </header>
        <Suspense>
          <LinkError searchParams={searchParams} message={t.auth.linkFailed} />
        </Suspense>
        {IS_LIVE ? (
          <LoginForm lang={locale} t={t.auth} />
        ) : (
          <p className="text-sm text-ink-2">
            {t.common.demoNote.split("·")[0].trim()} ·{" "}
            <Link href={`/${locale}/patients`} className="font-semibold text-ink underline">
              {t.nav.patients}
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}

async function LinkError({ searchParams, message }: { searchParams: PageProps<"/[lang]/login">["searchParams"]; message: string }) {
  const { error } = await searchParams;
  if (error !== "link") return null;
  return (
    <p role="alert" className="text-sm text-flag">
      {message}
    </p>
  );
}

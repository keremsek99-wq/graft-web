"use client";

import { useActionState } from "react";
import { sendCode, verifyCode, type LoginState } from "@/app/[lang]/login/actions";
import type { Dictionary } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";

const field = "w-full rounded-xl border border-line bg-surface px-4 py-3 text-base outline-none focus:border-ink";
const button = "w-full rounded-xl bg-ink px-4 py-3 font-semibold text-paper disabled:opacity-60";

export function LoginForm({ lang, t }: { lang: string; t: Dictionary["auth"] }) {
  const [emailState, emailAction, sending] = useActionState(sendCode, { step: "email", email: "" } as LoginState);
  const [codeState, codeAction, verifying] = useActionState(verifyCode, { step: "code", email: "" } as LoginState);

  if (emailState.step === "email") {
    return (
      <form action={emailAction} className="flex flex-col gap-3">
        <input type="hidden" name="lang" value={lang} />
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          {t.email}
          <input name="email" type="email" autoComplete="email" required defaultValue={emailState.email} className={field} />
        </label>
        {emailState.error ? <p role="alert" className="text-sm text-flag">{t[emailState.error]}</p> : null}
        <button type="submit" disabled={sending} className={button}>
          {t.sendCode}
        </button>
      </form>
    );
  }

  const error = codeState.email === emailState.email ? codeState.error : undefined;
  return (
    <form action={codeAction} className="flex flex-col gap-3">
      <p className="text-sm text-ink-2">{fmt(t.codeSent, { email: emailState.email })}</p>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="email" value={emailState.email} />
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        {t.code}
        <input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          className={`${field} tracking-[0.4em]`}
        />
      </label>
      {error ? <p role="alert" className="text-sm text-flag">{t[error]}</p> : null}
      <button type="submit" disabled={verifying} className={button}>
        {t.verify}
      </button>
      <a href={`/${lang}/login`} className="text-center text-sm text-ink-2 underline">
        {t.otherEmail}
      </a>
    </form>
  );
}

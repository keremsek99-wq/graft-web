"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { INVITE_LANGUAGES, inviteMessage } from "@/content/invite-messages";
import { Icon } from "@/components/ui/Icon";
import type { PatientLanguage } from "@/lib/domain/types";
import type { Dictionary } from "@/lib/i18n";

function newToken() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 10).toUpperCase();
}

export function CopyButton({ text, labels }: { text: string; labels: { copy: string; copied: string } }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard?.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="flex flex-none items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold hover:border-ink"
    >
      <Icon name={copied ? "check" : "copy"} size={14} />
      {copied ? labels.copied : labels.copy}
    </button>
  );
}

export function InviteBuilder({
  clinicName,
  clinicCode,
  domain,
  defaultLanguage,
  createInvite,
  labels,
}: {
  clinicName: string;
  clinicCode: string;
  domain: string;
  defaultLanguage: PatientLanguage;
  /** Live mode: stores the invite and returns its token. Demo mode makes a throwaway token in the browser. */
  createInvite?: (input: { firstName: string; language: PatientLanguage }) => Promise<{ token: string } | { error: string }>;
  labels: Dictionary["invite"] & { copy: string; copied: string };
}) {
  const [name, setName] = useState("");
  const [lang, setLang] = useState<PatientLanguage>(defaultLanguage);
  const [token, setToken] = useState<string | null>(null);
  const [qr, setQr] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const link = token ? `https://${domain}/i/${token}` : "";
  const message = token ? inviteMessage(lang, { name, clinic: clinicName, link }) : "";
  const dir = INVITE_LANGUAGES.find((l) => l.code === lang)?.dir ?? "ltr";

  useEffect(() => {
    if (!link) return;
    QRCode.toString(link, { type: "svg", margin: 1, color: { dark: "#1A1916", light: "#FFFFFF" } }).then(setQr);
  }, [link]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
      <form
        className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!createInvite) {
            setToken(newToken());
            return;
          }
          setBusy(true);
          setFailed(false);
          const result = await createInvite({ firstName: name, language: lang });
          setBusy(false);
          if ("token" in result) setToken(result.token);
          else setFailed(true);
        }}
      >
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-semibold">{labels.firstName}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={labels.firstNamePlaceholder} className="rounded-xl border border-line px-3 py-2.5" />
        </label>
        <fieldset className="flex flex-col gap-1.5 text-sm">
          <legend className="mb-1.5 font-semibold">{labels.language}</legend>
          <div className="grid grid-cols-3 gap-1.5">
            {INVITE_LANGUAGES.map((l) => (
              <label key={l.code} className={`cursor-pointer rounded-lg border px-2 py-2 text-center ${lang === l.code ? "border-ink bg-ink font-semibold text-paper" : "border-line hover:border-ink"}`}>
                <input type="radio" name="lang" value={l.code} checked={lang === l.code} onChange={() => setLang(l.code)} className="sr-only" />
                {l.label}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" disabled={busy} className="rounded-xl bg-ink px-4 py-3 font-semibold text-paper hover:bg-ink/90 disabled:opacity-60">
          {labels.create}
        </button>
        {failed ? <p role="alert" className="text-sm text-flag">{labels.createFailed}</p> : null}
        <div className="flex flex-col gap-1 border-t border-line pt-4 text-sm">
          <span className="text-xs text-ink-2">{labels.clinicCode}</span>
          <span className="font-serif text-2xl font-medium tracking-wide">{clinicCode}</span>
          <span className="text-xs text-ink-2">{labels.clinicCodeHint}</span>
        </div>
      </form>

      {token ? (
        <div className="flex flex-col gap-4">
          <section className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">{labels.link}</h2>
              <CopyButton text={link} labels={labels} />
            </div>
            <code className="rounded-lg bg-paper-2 px-3 py-2 text-sm break-all">{link}</code>
          </section>
          <div className="grid gap-4 md:grid-cols-[200px_minmax(0,1fr)]">
            <section className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-4">
              <h2 className="self-start text-sm font-semibold">{labels.qr}</h2>
              <div className="w-40" role="img" aria-label={labels.qr} dangerouslySetInnerHTML={{ __html: qr }} />
            </section>
            <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">{labels.message}</h2>
                <CopyButton text={message} labels={labels} />
              </div>
              <p dir={dir} lang={lang} className="rounded-xl bg-[#E7F6E9] px-4 py-3 text-[15px] leading-relaxed">
                {message}
              </p>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(message)}`}
                target="_blank"
                rel="noreferrer"
                className="flex w-fit items-center gap-2 rounded-xl border border-ink px-4 py-2 text-sm font-semibold hover:bg-ink hover:text-paper"
              >
                <Icon name="whatsapp" size={16} />
                {labels.openWhatsapp}
              </a>
              <p className="text-xs text-ink-2">{labels.translationNote}</p>
            </section>
          </div>
          {createInvite ? null : <p className="text-xs text-ink-2">{labels.demoNote}</p>}
        </div>
      ) : (
        <div className="flex items-center justify-center rounded-2xl border-2 border-dashed border-line p-10 text-center text-ink-2">{labels.lead}</div>
      )}
    </div>
  );
}

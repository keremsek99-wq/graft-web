"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BrandInput, SaveResult } from "@/app/[lang]/(panel)/actions";
import { INVITE_LANGUAGES } from "@/content/invite-messages";
import { PhoneFrame } from "@/components/demo/PhoneFrame";
import { TodayScreen } from "@/components/demo/TodayScreen";
import { guardAccent } from "@/lib/branding/contrast";
import { MAX_LOGO_BYTES } from "@/lib/branding/logo";
import type { Clinic, Locale, PatientLanguage } from "@/lib/domain/types";
import { fmt, type Dictionary } from "@/lib/i18n";

const SWATCHES = ["#1F4E79", "#2F4B3C", "#7A3E2B", "#4B3F72", "#F2B705", "#D32F2F"];

export function BrandEditor({
  clinic,
  locale,
  labels,
  save,
  uploadLogo,
  removeLogo,
}: {
  clinic: Clinic;
  locale: Locale;
  labels: Dictionary["brand"] & { save: string };
  /** Live mode: writes the clinic row (owner only). Demo mode keeps changes in the page. */
  save?: (input: BrandInput) => Promise<SaveResult>;
  /** Live mode: owner uploads or removes the logo; demo mode previews the picked file only. */
  uploadLogo?: (form: FormData) => Promise<SaveResult>;
  removeLogo?: () => Promise<SaveResult>;
}) {
  const router = useRouter();
  const [name, setName] = useState(clinic.name);
  const [initials, setInitials] = useState(clinic.initials);
  const [color, setColor] = useState(clinic.primaryColor);
  const [whatsapp, setWhatsapp] = useState(clinic.whatsapp);
  const [google, setGoogle] = useState(clinic.reviewLinks.google ?? "");
  const [trustpilot, setTrustpilot] = useState(clinic.reviewLinks.trustpilot ?? "");
  const [language, setLanguage] = useState<PatientLanguage>(clinic.defaultLanguage);
  const [saved, setSaved] = useState(false);
  const [result, setResult] = useState<SaveResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [logoUrl, setLogoUrl] = useState(clinic.logoUrl);
  const [logoNote, setLogoNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [logoBusy, setLogoBusy] = useState(false);

  const logoError = (r: Extract<SaveResult, { ok: false }>) =>
    r.error === "owner_only" ? labels.ownerOnly : r.error === "invalid" ? labels.logoInvalid : labels.failed;

  async function pickLogo(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_LOGO_BYTES) {
      setLogoNote({ ok: false, text: labels.logoTooLarge });
      return;
    }
    if (!uploadLogo) {
      setLogoUrl(URL.createObjectURL(file));
      setLogoNote({ ok: true, text: labels.logoDemo });
      return;
    }
    const form = new FormData();
    form.set("logo", file);
    setLogoBusy(true);
    const r = await uploadLogo(form).catch((): SaveResult => ({ ok: false, error: "failed" }));
    setLogoBusy(false);
    if (r.ok) {
      setLogoUrl(URL.createObjectURL(file));
      setLogoNote({ ok: true, text: labels.logoSaved });
      router.refresh();
    } else {
      setLogoNote({ ok: false, text: logoError(r) });
    }
  }

  async function dropLogo() {
    if (!removeLogo) {
      setLogoUrl(undefined);
      setLogoNote(null);
      return;
    }
    setLogoBusy(true);
    const r = await removeLogo().catch((): SaveResult => ({ ok: false, error: "failed" }));
    setLogoBusy(false);
    if (r.ok) {
      setLogoUrl(undefined);
      setLogoNote(null);
      router.refresh();
    } else {
      setLogoNote({ ok: false, text: logoError(r) });
    }
  }

  const guard = guardAccent(color);
  const ratio = guard.contrastWithWhite.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const guardText =
    guard.reason === "invalid"
      ? labels.guardInvalid
      : guard.reason === "too_close_to_safety"
        ? labels.guardFallback
        : guard.reason === "darkened"
          ? fmt(labels.guardDarkened, { color: guard.color, ratio })
          : fmt(labels.guardOk, { ratio });

  const field = "rounded-xl border border-line bg-surface px-3 py-2.5 text-sm";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
      <form
        className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!save) {
            setSaved(true);
            return;
          }
          setBusy(true);
          const r = await save({ name, primaryColor: color, whatsapp, googleUrl: google, trustpilotUrl: trustpilot, defaultLanguage: language });
          setBusy(false);
          setResult(r);
          if (r.ok) router.refresh();
        }}
        onChange={() => {
          setSaved(false);
          setResult(null);
        }}
      >
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {labels.clinicName}
            <input className={field} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          {save ? null : (
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              {labels.initials}
              <input className={field} maxLength={3} value={initials} onChange={(e) => setInitials(e.target.value.toUpperCase())} />
            </label>
          )}
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-semibold">{labels.logo}</legend>
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex size-14 items-center justify-center overflow-hidden rounded-xl border border-line bg-surface text-sm font-semibold text-ink-2">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt={labels.logo} className="size-full object-contain p-1" />
              ) : (
                initials || clinic.initials
              )}
            </span>
            <label className={`cursor-pointer rounded-xl border border-line px-4 py-2 text-sm font-semibold ${logoBusy ? "pointer-events-none opacity-60" : ""}`}>
              {logoUrl ? labels.logoReplace : labels.logoUpload}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={logoBusy}
                onChange={(e) => {
                  e.stopPropagation();
                  void pickLogo(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {logoUrl ? (
              <button type="button" disabled={logoBusy} onClick={() => void dropLogo()} className="text-sm font-semibold text-ink-2 underline disabled:opacity-60">
                {labels.logoRemove}
              </button>
            ) : null}
          </div>
          <p className="text-xs text-ink-2">{labels.logoHint}</p>
          {logoNote ? (
            <p role={logoNote.ok ? "status" : "alert"} className={`text-sm ${logoNote.ok ? "text-normal" : "text-flag"}`}>
              {logoNote.text}
            </p>
          ) : null}
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-semibold">{labels.color}</legend>
          <div className="flex flex-wrap items-center gap-2">
            {SWATCHES.map((s) => (
              <button
                key={s}
                type="button"
                aria-label={s}
                aria-pressed={color.toUpperCase() === s}
                onClick={() => {
                  setColor(s);
                  setSaved(false);
                }}
                className={`size-9 rounded-full border-2 ${color.toUpperCase() === s ? "border-ink" : "border-transparent"}`}
                style={{ background: s }}
              />
            ))}
            <input type="color" aria-label={labels.color} value={/^#[0-9a-f]{6}$/i.test(color) ? color : "#000000"} onChange={(e) => setColor(e.target.value)} className="size-9 cursor-pointer rounded-full border border-line bg-transparent" />
            <input className={`${field} w-28 font-mono uppercase`} value={color} onChange={(e) => setColor(e.target.value)} aria-label="Hex" />
          </div>
          <p className={`flex items-start gap-2 text-sm ${guard.usedFallback ? "text-flag" : "text-ink-2"}`}>
            <span className="mt-1 size-3 flex-none rounded-full" style={{ background: guard.color }} aria-hidden />
            {guardText}
          </p>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {labels.whatsapp}
            <input className={field} inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {labels.defaultLanguage}
            <select className={field} value={language} onChange={(e) => setLanguage(e.target.value as PatientLanguage)}>
              {INVITE_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {labels.google}
            <input className={field} type="url" value={google} onChange={(e) => setGoogle(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {labels.trustpilot}
            <input className={field} type="url" value={trustpilot} onChange={(e) => setTrustpilot(e.target.value)} />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
          <button type="submit" disabled={busy} className="rounded-xl bg-ink px-5 py-2.5 font-semibold text-paper disabled:opacity-60">
            {labels.save}
          </button>
          {saved && <span className="text-sm text-normal">{labels.saved}</span>}
          {result?.ok && <span className="text-sm text-normal">{labels.savedLive}</span>}
          {result && !result.ok && (
            <span role="alert" className="text-sm text-flag">
              {result.error === "owner_only" ? labels.ownerOnly : result.error === "invalid" ? labels.invalid : labels.failed}
            </span>
          )}
        </div>
      </form>

      <div className="flex flex-col items-center gap-3">
        <span className="text-sm font-semibold text-ink-2">{labels.preview}</span>
        <PhoneFrame scale={0.72} accent={guard.color} label={labels.preview}>
          <TodayScreen clinicName={name || clinic.name} clinicInitials={initials || clinic.initials} clinicLogoUrl={logoUrl} day={21} />
        </PhoneFrame>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { HeadIllustration } from "@/components/demo/HeadIllustration";
import { Icon } from "@/components/ui/Icon";
import { addDays, formatDateEn } from "@/lib/domain/dates";
import { symptomsForDay } from "@/lib/domain/phase-engine";
import type { Symptom } from "@/content/phases";
import type { Angle } from "@/lib/domain/types";

type Clinic = { name: string; initials: string };

function ClinicMark({ clinic, size = 40 }: { clinic: Clinic; size?: number }) {
  return (
    <span
      className="flex flex-none items-center justify-center rounded-[11px] border border-line bg-surface text-[13px] font-semibold text-ink-2"
      style={{ width: size, height: size }}
    >
      {clinic.initials}
    </span>
  );
}

function BackButton({ onClick, dark = false }: { onClick: () => void; dark?: boolean }) {
  return (
    <button
      type="button"
      aria-label="Back"
      onClick={onClick}
      className={`flex size-9 items-center justify-center rounded-full ${dark ? "bg-[#2A2926] text-[#EDEAE3]" : "border border-line bg-paper-2"}`}
    >
      <Icon name="chevron-left" size={16} />
    </button>
  );
}

export function WelcomeScreen({ clinic, onJoin }: { clinic: Clinic; onJoin: () => void }) {
  return (
    <div className="flex h-full flex-col gap-6 px-6 pt-14 pb-8">
      <div className="flex items-center gap-3">
        <ClinicMark clinic={clinic} />
        <div className="flex flex-col">
          <span className="text-[15px] font-semibold">{clinic.name}</span>
          <span className="text-[13px] text-ink-2">
            invited you to <span className="font-serif font-semibold text-ink">graft</span>
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-4 rounded-3xl border border-line bg-paper-2 p-5">
        <div className="flex items-center gap-3">
          <div className="flex flex-1 flex-col gap-2">
            <HeadIllustration angle="front" day={0} preOp watermark={false} className="h-[150px] w-full rounded-2xl" />
            <span className="text-[13px] text-ink-2">Month 0 · today</span>
          </div>
          <Icon name="chevron-right" size={18} className="text-ink-2" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="flex h-[150px] items-center justify-center rounded-2xl border-2 border-dashed border-accent">
              <span className="flex size-11 items-center justify-center rounded-full bg-accent text-white">
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
                  <path d="M5 3l8 5-8 5z" fill="currentColor" />
                </svg>
              </span>
            </div>
            <span className="text-[13px] text-ink-2">Month 12 · your video</span>
          </div>
        </div>
        <div className="flex justify-between" aria-hidden>
          {Array.from({ length: 13 }, (_, i) => (
            <span key={i} className={`h-1.5 w-4 rounded-full ${i === 0 ? "bg-ink" : i === 12 ? "bg-accent" : "bg-line-2"}`} />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h1 className="font-serif text-[32px] leading-[1.15] font-medium">In 12 months, you&apos;ll have your own transformation video.</h1>
        <p className="text-base leading-normal text-ink-2">Your clinic guides your recovery day by day. When it&apos;s time for a photo, GRAFT lines it up with the last one.</p>
      </div>
      <div className="mt-auto flex flex-col gap-3">
        <button type="button" onClick={onJoin} className="h-[54px] rounded-2xl bg-accent text-[17px] font-semibold text-white">
          Join with your invite
        </button>
        <button type="button" onClick={onJoin} className="py-2 text-[15px] font-medium">
          I have a clinic code
        </button>
        <p className="text-center text-xs text-ink-2">Your clinic&apos;s instructions come first.</p>
      </div>
    </div>
  );
}

export function NormalScreen({ clinic, day, onBack }: { clinic: Clinic; day: number; onBack: () => void }) {
  const { normal, flags } = symptomsForDay(day);
  const [open, setOpen] = useState<string | null>(normal.find((s) => s.key === "shedding")?.key ?? normal[0]?.key ?? null);
  const [flagged, setFlagged] = useState<Symptom | null>(null);
  const week = Math.max(1, Math.ceil(day / 7));

  return (
    <div className="relative flex h-full flex-col gap-4 px-6 pt-[52px] pb-6">
      <BackButton onClick={onBack} />
      <div className="flex flex-col gap-1">
        <h1 className="font-serif text-[32px] leading-tight font-medium">Is this normal?</h1>
        <p className="text-[15px] text-ink-2">Week {week} · tap what you notice</p>
      </div>
      <div className="-mr-2 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-2">
        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold tracking-[0.08em] text-normal">USUALLY NORMAL NOW</h2>
          <ul className="overflow-hidden rounded-[18px] border border-line bg-surface">
            {normal.map((s, i) => {
              const isOpen = open === s.key;
              return (
                <li key={s.key} className={i ? "border-t border-line" : ""}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : s.key)}
                    className={`flex min-h-[46px] w-full items-center justify-between gap-3 px-3.5 text-left text-[15px] ${isOpen ? "bg-normal-tint font-semibold" : ""}`}
                  >
                    {s.label.en}
                    {isOpen ? (
                      <span className="rounded-full border border-normal px-2 py-0.5 text-xs font-semibold text-normal">Normal</span>
                    ) : (
                      <Icon name="chevron-right" size={14} className="text-ink-2" />
                    )}
                  </button>
                  {isOpen && <p className="bg-normal-tint px-3.5 pb-3.5 text-sm leading-snug text-[#3F3C36]">{s.explanation.en}</p>}
                </li>
              );
            })}
          </ul>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold tracking-[0.08em] text-flag">WRITE TO YOUR CLINIC</h2>
          <ul className="overflow-hidden rounded-[18px] border border-line bg-surface">
            {flags.map((s, i) => (
              <li key={s.key} className={i ? "border-t border-line" : ""}>
                <button type="button" onClick={() => setFlagged(s)} className="flex min-h-[46px] w-full items-center justify-between gap-3 px-3.5 text-left text-[15px]">
                  {s.label.en}
                  <span className="text-xs font-semibold text-flag">Message</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="text-center text-xs text-ink-2">Not a diagnosis. Your clinic&apos;s instructions come first.</p>

      {flagged && (
        <div className="absolute inset-0 flex items-end bg-ink/40" role="dialog" aria-modal="true" aria-label="Message your clinic">
          <div className="flex w-full flex-col gap-4 rounded-t-[28px] bg-paper px-6 pt-6 pb-8">
            <div className="flex items-center gap-2 text-flag">
              <Icon name="flag" size={18} />
              <span className="text-sm font-semibold">Write to {clinic.name} now</span>
            </div>
            <p className="rounded-2xl bg-[#E7F6E9] px-4 py-3 text-[15px] leading-snug">
              Hi, I&apos;m on day {day} after my procedure and I have: {flagged.label.en.charAt(0).toLowerCase() + flagged.label.en.slice(1)}.
            </p>
            <button type="button" disabled className="flex h-[52px] items-center justify-center gap-2 rounded-2xl bg-flag text-base font-semibold text-white opacity-90">
              <Icon name="whatsapp" size={18} />
              Open WhatsApp
            </button>
            <p className="text-center text-xs text-ink-2">Demo: WhatsApp doesn&apos;t open. In the app this goes straight to your clinic&apos;s number.</p>
            <button type="button" onClick={() => setFlagged(null)} className="py-1 text-[15px] font-medium">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const MONTH_DAYS = [0, 30, 61, 91, 122, 152, 183, 213, 244, 274, 304, 335, 365];

export function TimelapseScreen({ clinic, onBack, onShare }: { clinic: Clinic; onBack: () => void; onShare: () => void }) {
  const [angle, setAngle] = useState<Angle>("front");
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [square, setSquare] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % MONTH_DAYS.length), 900);
    return () => clearInterval(id);
  }, [playing]);

  return (
    <div className="flex h-full flex-col gap-3.5 px-6 pt-[52px] pb-7">
      <div className="flex items-center justify-between">
        <BackButton onClick={onBack} />
        <span className="text-[13px] text-ink-2">Day 365 · complete</span>
      </div>
      <h1 className="font-serif text-[32px] leading-tight font-medium">Your 12 months</h1>
      <div role="tablist" aria-label="Angle" className="grid grid-cols-3 gap-1 rounded-xl bg-[#EAE5DC] p-1">
        {(["front", "crown", "donor"] as Angle[]).map((a) => (
          <button key={a} role="tab" aria-selected={angle === a} onClick={() => setAngle(a)} className={`h-[34px] rounded-[9px] text-sm capitalize ${angle === a ? "bg-surface font-semibold" : "text-ink-2"}`}>
            {a}
          </button>
        ))}
      </div>
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause" : "Play"}
          className="relative overflow-hidden rounded-[20px] bg-[#E9E3D9]"
          style={{ width: square ? 300 : 196, height: square ? 300 : 348 }}
        >
          {MONTH_DAYS.map((d, i) => (
            <span key={d} className="absolute inset-0 transition-opacity duration-[400ms]" style={{ opacity: i === frame ? 1 : 0 }}>
              <HeadIllustration angle={angle} day={d} preOp={d === 0} zones={["hairline", "crown"]} watermark={false} className="h-full w-full object-cover" />
            </span>
          ))}
          <span className="absolute top-2.5 left-2.5 flex size-7 items-center justify-center rounded-lg bg-surface text-[10px] font-semibold text-ink-2">{clinic.initials}</span>
          <span className="absolute top-2.5 right-2.5 rounded-md bg-ink/80 px-1.5 py-0.5 text-[10px] font-semibold tracking-widest text-paper">DEMO</span>
          <span className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 bg-ink px-3 py-2.5 text-left text-paper">
            <span className="font-serif text-[17px] font-medium">{frame === 0 ? "Month 0 · before" : `Month ${frame}`}</span>
            <span className="text-[10.5px] text-[#C9C4BA]">Procedure 4 Dec 2025 · photo {formatDateEn(addDays("2025-12-04", MONTH_DAYS[frame]))}</span>
          </span>
        </button>
      </div>
      <div className="flex items-center justify-between" aria-hidden>
        {MONTH_DAYS.map((d, i) => (
          <span key={d} className={`w-[3px] rounded-full ${i <= frame ? "bg-accent" : "bg-line-2"}`} style={{ height: i % 3 === 0 ? 14 : 8 }} />
        ))}
      </div>
      <div className="flex justify-center gap-2">
        {[false, true].map((sq) => (
          <button
            key={String(sq)}
            type="button"
            onClick={() => setSquare(sq)}
            aria-pressed={square === sq}
            className={`h-8 rounded-full px-3.5 text-[13px] ${square === sq ? "border-[1.5px] border-ink bg-surface font-semibold" : "border border-line text-ink-2"}`}
          >
            {sq ? "1:1" : "9:16"}
          </button>
        ))}
      </div>
      <div className="mt-auto flex flex-col gap-2">
        <button type="button" className="h-[54px] rounded-2xl bg-accent text-[17px] font-semibold text-white">
          Save to Photos
        </button>
        <button type="button" onClick={onShare} className="py-2.5 text-[15px] font-medium">
          Share with {clinic.name}…
        </button>
      </div>
    </div>
  );
}

export function ConsentScreen({ clinic, onBack, onDone }: { clinic: Clinic; onBack: () => void; onDone: (granted: boolean) => void }) {
  const [version, setVersion] = useState<"blur" | "face">("blur");
  const facts = [
    "This is the exact video they would post. You approve each version separately.",
    "Dates stay on the video. No filters or retouching.",
    "Withdraw any time in Settings and the clinic is told to take it down.",
    "Saying no changes nothing about your care. No payment, discount or gift is offered for yes.",
  ];
  return (
    <div className="flex h-full flex-col gap-4 px-6 pt-[52px] pb-7">
      <BackButton onClick={onBack} />
      <h1 className="font-serif text-[28px] leading-tight font-medium">Let {clinic.name} share this video?</h1>
      <div className="flex items-stretch gap-3.5">
        <div className="relative h-[138px] w-28 flex-none overflow-hidden rounded-[14px]">
          <HeadIllustration angle="front" day={365} watermark={false} className="h-full w-full" />
          {version === "blur" && <span className="absolute inset-x-5 top-[46%] h-[26%] rounded-full bg-[#C9BFB1]/90 backdrop-blur-sm" />}
        </div>
        <fieldset className="flex flex-1 flex-col gap-2">
          <legend className="mb-2 text-xs font-semibold tracking-[0.08em] text-ink-2">VERSION</legend>
          {(["blur", "face"] as const).map((v) => (
            <label key={v} className={`flex cursor-pointer items-center gap-2.5 rounded-[14px] p-3 text-[15px] ${version === v ? "border-[1.5px] border-ink bg-surface font-semibold" : "border border-line bg-paper-2"}`}>
              <input type="radio" name="version" checked={version === v} onChange={() => setVersion(v)} className="accent-ink" />
              {v === "blur" ? "Face blurred" : "Face visible"}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="flex flex-col gap-2.5 rounded-[18px] border border-line bg-paper-2 p-4">
        {facts.map((f) => (
          <p key={f} className="flex gap-2.5 text-sm leading-snug">
            <Icon name="check" size={18} className="mt-px flex-none" />
            {f}
          </p>
        ))}
        <span className="pt-0.5 text-sm font-semibold underline">Read the full consent text (v1.0)</span>
      </div>
      <div className="mt-auto flex flex-col gap-2">
        <button type="button" onClick={() => onDone(true)} className="h-[54px] rounded-2xl bg-accent text-[17px] font-semibold text-white">
          Allow the {version === "blur" ? "blurred" : "face-visible"} version
        </button>
        <button type="button" onClick={() => onDone(false)} className="py-2.5 text-[15px] font-medium">
          Not now
        </button>
        <p className="text-center text-xs text-ink-2">Your choice is saved with the date, time and text version.</p>
      </div>
    </div>
  );
}

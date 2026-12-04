"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CameraScreen } from "@/components/demo/CameraScreen";
import { PhoneFrame } from "@/components/demo/PhoneFrame";
import { ConsentScreen, NormalScreen, TimelapseScreen, WelcomeScreen } from "@/components/demo/screens";
import { TodayScreen } from "@/components/demo/TodayScreen";
import { phaseForDay } from "@/lib/domain/phase-engine";
import type { Locale } from "@/lib/domain/types";
import type { Dictionary } from "@/lib/i18n";

type Screen = "welcome" | "today" | "normal" | "camera" | "timelapse" | "consent";
const SCREENS: Screen[] = ["welcome", "today", "normal", "camera", "timelapse", "consent"];

export function DemoShell({
  clinic,
  locale,
  labels,
  panelHref,
}: {
  clinic: { name: string; initials: string; color: string };
  locale: Locale;
  labels: Dictionary["demo"];
  panelHref: string;
}) {
  const [screen, setScreen] = useState<Screen>("welcome");
  const [day, setDay] = useState(21);
  const [toast, setToast] = useState<string | null>(null);
  const [scale, setScale] = useState(0.86);

  useEffect(() => {
    const fit = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const byWidth = (w - 32) / 402;
      const byHeight = w < 1024 ? 2 : (h - 48) / 856;
      setScale(Math.max(0.6, Math.min(1, byWidth, byHeight)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  const go = (s: Screen) => setScreen(s);
  const c = { name: clinic.name, initials: clinic.initials };

  return (
    <div className="flex flex-wrap items-start justify-center gap-10">
      <section className="flex max-w-md flex-[1_1_320px] flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Link href={panelHref} className="text-sm font-semibold text-ink-2 hover:text-ink">
            ← {labels.backToPanel}
          </Link>
          <h1 className="font-serif text-4xl font-medium">{labels.title}</h1>
          <p className="leading-relaxed text-ink-2">{labels.lead}</p>
        </div>

        <label className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4">
          <span className="flex items-baseline justify-between gap-3 text-sm font-semibold">
            {labels.dayControl}
            <span className="font-serif text-2xl font-medium tabular">{day}</span>
          </span>
          <input type="range" min={0} max={365} value={day} onChange={(e) => setDay(Number(e.target.value))} className="accent-ink" />
          <span className="text-xs text-ink-2">
            {phaseForDay(day).name[locale]} · {labels.dayHint}
          </span>
        </label>

        <nav aria-label={labels.screens} className="flex flex-col gap-2">
          <span className="text-xs font-semibold tracking-[0.08em] text-ink-2 uppercase">{labels.screens}</span>
          <div className="flex flex-wrap gap-1.5">
            {SCREENS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => go(s)}
                aria-current={screen === s ? "true" : undefined}
                className={`rounded-full border px-3 py-1.5 text-sm ${screen === s ? "border-ink bg-ink font-semibold text-paper" : "border-line bg-surface hover:border-ink"}`}
              >
                {labels[s]}
              </button>
            ))}
          </div>
        </nav>
        {screen === "camera" && <p className="rounded-2xl border border-line bg-paper-2 p-4 text-sm leading-relaxed text-ink-2">{labels.cameraNote}</p>}
      </section>

      <div className="relative">
        <PhoneFrame scale={scale} accent={clinic.color} dark={screen === "camera"} label={labels[screen]}>
          {screen === "welcome" && <WelcomeScreen clinic={c} onJoin={() => go("today")} />}
          {screen === "today" && <TodayScreen clinicName={c.name} clinicInitials={c.initials} day={day} onCamera={() => go("camera")} onNormal={() => go("normal")} onPhotos={() => go("timelapse")} />}
          {screen === "normal" && <NormalScreen key={day} clinic={c} day={day} onBack={() => go("today")} />}
          {screen === "camera" && <CameraScreen onBack={() => go("today")} onDone={() => go("today")} />}
          {screen === "timelapse" && <TimelapseScreen clinic={c} onBack={() => go("today")} onShare={() => go("consent")} />}
          {screen === "consent" && (
            <ConsentScreen
              clinic={c}
              onBack={() => go("timelapse")}
              onDone={(granted) => {
                setToast(granted ? "Saved · v1.0 · " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "Nothing shared");
                go("timelapse");
              }}
            />
          )}
          {toast && (
            <div role="status" className="absolute inset-x-6 bottom-28 rounded-2xl bg-ink px-4 py-3 text-center text-sm font-semibold text-paper">
              {toast}
            </div>
          )}
        </PhoneFrame>
      </div>
    </div>
  );
}

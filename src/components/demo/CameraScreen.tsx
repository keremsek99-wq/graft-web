"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HeadIllustration } from "@/components/demo/HeadIllustration";
import { Icon } from "@/components/ui/Icon";

type Mode = "idle" | "starting" | "live" | "simulated" | "captured";
type Light = "ok" | "dark" | "bright" | "backlit";

const HOLD_MS = 1500;
const OK = "#7DBE97";

/**
 * Browser version of the ghost camera. Live: camera preview, ghost outline,
 * real light check, device tilt where the browser exposes it, auto shutter.
 * The frame stays in memory on this device and is dropped on leave.
 * Face landmarks and distance come from Vision in the iOS app (phase B).
 */
export function CameraScreen({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sampleRef = useRef<HTMLCanvasElement | null>(null);
  const holdStart = useRef<number | null>(null);
  const tiltRef = useRef<{ ok: boolean; known: boolean }>({ ok: true, known: false });

  const [mode, setMode] = useState<Mode>("idle");
  const [light, setLight] = useState<Light>("ok");
  const [levelOk, setLevelOk] = useState(true);
  const [progress, setProgress] = useState(0);
  const [shot, setShot] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const feedback = useCallback(() => {
    try {
      navigator.vibrate?.(30);
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch {
      /* feedback is optional */
    }
  }, []);

  const capture = useCallback(() => {
    const video = videoRef.current;
    if (mode === "live" && video && video.videoWidth) {
      const canvas = document.createElement("canvas");
      const w = 600;
      const h = Math.round((w * 440) / 342);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      const scale = Math.max(w / video.videoWidth, h / video.videoHeight);
      const dw = video.videoWidth * scale;
      const dh = video.videoHeight * scale;
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, (w - dw) / 2, (h - dh) / 2, dw, dh);
      setShot(canvas.toDataURL("image/jpeg", 0.85));
    } else {
      setShot(null);
    }
    feedback();
    stop();
    setMode("captured");
  }, [mode, feedback, stop]);

  const start = useCallback(async () => {
    setError(null);
    setMode("starting");
    const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
    if (DOE?.requestPermission) {
      try {
        await DOE.requestPermission();
      } catch {
        /* tilt stays unknown */
      }
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser has no camera access. Showing a simulation.");
      setMode("simulated");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 } }, audio: false });
      streamRef.current = stream;
      setMode("live");
    } catch {
      setError("Camera permission was not given. Showing a simulation.");
      setMode("simulated");
    }
  }, []);

  useEffect(() => {
    if (mode === "live" && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => undefined);
    }
  }, [mode]);

  useEffect(() => {
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      tiltRef.current = { known: true, ok: Math.abs(e.gamma) < 6 && Math.abs(e.beta - 85) < 15 };
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => window.removeEventListener("deviceorientation", onTilt);
  }, []);

  useEffect(() => {
    if (mode !== "live" && mode !== "simulated") return;
    const id = window.setInterval(() => {
      let lightState: Light = "ok";
      const video = videoRef.current;
      if (mode === "live" && video && video.videoWidth) {
        sampleRef.current ??= document.createElement("canvas");
        const c = sampleRef.current;
        c.width = 32;
        c.height = 32;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, 32, 32);
          const data = ctx.getImageData(0, 0, 32, 32).data;
          let all = 0;
          let center = 0;
          let centerN = 0;
          for (let i = 0; i < data.length; i += 4) {
            const y = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
            all += y;
            const px = (i / 4) % 32;
            const py = Math.floor(i / 4 / 32);
            if (px > 9 && px < 22 && py > 7 && py < 24) {
              center += y;
              centerN++;
            }
          }
          const mean = all / (data.length / 4);
          const centerMean = center / centerN;
          if (mean < 60) lightState = "dark";
          else if (mean > 215) lightState = "bright";
          else if (mean - centerMean > 45) lightState = "backlit";
        }
      }
      const tiltOk = tiltRef.current.known ? tiltRef.current.ok : true;
      setLight(lightState);
      setLevelOk(tiltOk);
      const ready = lightState === "ok" && tiltOk;
      const now = performance.now();
      if (!ready) {
        holdStart.current = null;
        setProgress(0);
        return;
      }
      holdStart.current ??= now;
      const p = Math.min(1, (now - holdStart.current) / HOLD_MS);
      setProgress(p);
      if (p >= 1) {
        holdStart.current = null;
        capture();
      }
    }, 120);
    return () => window.clearInterval(id);
  }, [mode, capture]);

  const lightLabel: Record<Light, string> = { ok: "Light", dark: "More light", bright: "Too bright", backlit: "Light behind you" };
  const circumference = 2 * Math.PI * 160;

  return (
    <div className="flex h-full flex-col gap-3.5 px-6 pt-[52px] pb-7">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Close camera"
          onClick={() => {
            stop();
            onBack();
          }}
          className="flex size-9 items-center justify-center rounded-full bg-[#2A2926]"
        >
          <Icon name="x" size={14} />
        </button>
        <div className="flex flex-col items-center">
          <span className="text-[15px] font-semibold">Front</span>
          <span className="text-xs text-[#9C978D]">1 of 3 · Week 3</span>
        </div>
        <span className="size-9" />
      </div>

      <div className="relative h-[440px] overflow-hidden rounded-[28px] bg-[#1E1D1B]">
        {mode === "live" && <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />}
        {mode === "simulated" && <HeadIllustration angle="front" day={21} watermark={false} className="absolute inset-0 h-full w-full opacity-70" />}
        {mode === "captured" &&
          (shot ? (
            // eslint-disable-next-line @next/next/no-img-element -- in-memory data URL, never uploaded
            <img src={shot} alt="Your photo, kept on this device" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <HeadIllustration angle="front" day={21} watermark={false} className="absolute inset-0 h-full w-full" />
          ))}

        {(mode === "live" || mode === "simulated") && (
          <svg viewBox="0 0 342 440" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
            <g fill="none" stroke="#F5F2EC" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="5 5">
              <ellipse cx="171" cy="226" rx="92" ry="118" />
              <path d="M84 196c-4-74 36-110 89-110s93 36 89 110c-14-30-38-44-62-44-18 8-36 8-54 0-24 0-48 14-62 44z" />
            </g>
            <line x1="96" y1="214" x2="246" y2="214" stroke={levelOk ? OK : "#F5F2EC"} strokeWidth="1.5" />
            <line x1="171" y1="128" x2="171" y2="326" stroke={OK} strokeOpacity="0.8" strokeWidth="1.5" strokeDasharray="3 5" />
            <circle cx="171" cy="220" r="160" fill="none" stroke="#F5F2EC" strokeOpacity="0.18" strokeWidth="3" />
            <circle
              cx="171"
              cy="220"
              r="160"
              fill="none"
              stroke={OK}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={`${progress * circumference} ${circumference}`}
              transform="rotate(-90 171 220)"
            />
          </svg>
        )}

        {mode !== "captured" && <span className="absolute top-4 left-4 rounded-[10px] bg-[#121211] px-2.5 py-1 text-xs font-semibold">Ghost · Day 14 · 35%</span>}

        {(mode === "idle" || mode === "starting") && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center">
            <Icon name="camera" size={32} />
            <p className="text-[15px] leading-snug text-[#C9C4BA]">Your last photo sits on top of the camera as a ghost. Line up with it and the photo takes itself.</p>
            <button type="button" onClick={start} disabled={mode === "starting"} className="rounded-2xl bg-[#EDEAE3] px-5 py-3 text-[15px] font-semibold text-ink">
              {mode === "starting" ? "Opening camera…" : "Turn on camera"}
            </button>
          </div>
        )}

        {mode === "captured" && (
          <span className="absolute top-4 left-4 flex items-center gap-1.5 rounded-[10px] bg-[#121211] px-2.5 py-1 text-xs font-semibold text-[#7DBE97]">
            <Icon name="check" size={14} />
            Saved on this phone
          </span>
        )}
      </div>

      {mode === "captured" ? (
        <>
          <p className="text-center text-base leading-snug">
            Front done. Next: crown.
            <br />
            <span className="text-[#9C978D]">You can&apos;t see the screen for that one, so follow the beeps.</span>
          </p>
          <div className="mt-auto flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                stop();
                onDone();
              }}
              className="h-[54px] rounded-2xl bg-[#EDEAE3] text-[17px] font-semibold text-ink"
            >
              Done
            </button>
            <button
              type="button"
              onClick={() => {
                setShot(null);
                setProgress(0);
                void start();
              }}
              className="py-2 text-[15px] font-medium"
            >
              Retake
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="flex justify-center gap-2 text-[13px] font-semibold">
            <span className={`flex items-center gap-1.5 rounded-[14px] border px-2.5 py-1.5 ${levelOk ? "border-[#36533F] text-[#7DBE97]" : "border-[#4A4842]"}`}>
              {levelOk && <Icon name="check" size={12} />}Level
            </span>
            <span className={`flex items-center gap-1.5 rounded-[14px] border px-2.5 py-1.5 ${light === "ok" ? "border-[#36533F] text-[#7DBE97]" : "border-[#4A4842]"}`}>
              {light === "ok" && <Icon name="check" size={12} />}
              {lightLabel[light]}
            </span>
            <span className="flex items-center gap-1.5 rounded-[14px] border border-[#4A4842] px-2.5 py-1.5 text-[#9C978D]">Distance · in app</span>
          </div>
          <p className="text-center text-base leading-snug">
            {light === "dark" ? "Turn toward the window." : light === "backlit" ? "Face the light, not away from it." : "Hold still."}
            <br />
            <span className="text-[#9C978D]">It takes the photo by itself.</span>
          </p>
          {error && <p className="text-center text-xs text-[#C9C4BA]">{error}</p>}
          <div className="mt-auto flex items-center justify-center">
            <button type="button" aria-label="Take photo manually" onClick={capture} disabled={mode !== "live" && mode !== "simulated"} className="flex size-[76px] items-center justify-center rounded-full border-4 border-[#EDEAE3]">
              <span className="block size-[60px] rounded-full bg-[#EDEAE3]" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

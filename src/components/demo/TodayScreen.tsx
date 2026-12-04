import { Icon } from "@/components/ui/Icon";
import { growthAtWeek, phaseForDay } from "@/lib/domain/phase-engine";

type Props = {
  clinicName: string;
  clinicInitials: string;
  /** Uploaded logo; shown inside the same neutral badge as the initials. */
  clinicLogoUrl?: string;
  day: number;
  /** Interactive demo passes handlers; static previews leave them out. */
  onCamera?: () => void;
  onNormal?: () => void;
  onPhotos?: () => void;
};

const SHOT_WEEKS = new Set([0, 1, 2, 3, 4, 9, 13, 17, 22, 26, 30, 35, 39, 43, 48, 51]);

function shotLabel(day: number) {
  if (day <= 10) return "Take today's photos";
  if (day <= 28) return `Take week-${Math.ceil(day / 7)} photos`;
  return `Take month-${Math.round(day / 30.4375)} photos`;
}

/** Patient app "Today" screen (EN). Copy comes from the phase engine draft content. */
export function TodayScreen({ clinicName, clinicInitials, clinicLogoUrl, day, onCamera, onNormal, onPhotos }: Props) {
  const phase = phaseForDay(day);
  const week = Math.min(51, Math.floor(day / 7));
  const cards = [
    { key: "DO", text: phase.cards.do.en, icon: "check" as const, tone: "text-ink" },
    { key: "DON'T", text: phase.cards.dont.en, icon: "x" as const, tone: "text-ink" },
    { key: "NORMAL NOW", text: phase.cards.normal.en, icon: "info" as const, tone: "text-normal" },
  ];

  return (
    <div className="flex h-full flex-col gap-3.5 px-6 pt-[52px] pb-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center overflow-hidden rounded-[9px] border border-line bg-surface text-[11px] font-semibold text-ink-2">
            {clinicLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={clinicLogoUrl} alt="" className="size-full object-contain p-0.5" />
            ) : (
              clinicInitials
            )}
          </span>
          <span className="text-sm font-semibold">{clinicName}</span>
        </div>
        <span className="flex size-9 items-center justify-center rounded-full border border-line bg-paper-2" aria-hidden>
          <Icon name="patients" size={16} />
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-baseline gap-2.5">
          <span className="font-serif text-[56px] leading-none font-medium tracking-[-0.03em] tabular">Day {day}</span>
          <span className="text-[17px] text-ink-2">of 365</span>
        </div>
        <p className="text-[15px] text-ink-2">{phase.name.en}</p>
      </div>

      <div className="flex flex-col gap-2 rounded-[20px] border border-line bg-paper-2 p-4">
        <div className="flex h-14 items-end justify-between" aria-hidden>
          {Array.from({ length: 52 }, (_, w) => (
            <div key={w} className="flex flex-col items-center gap-1">
              <div
                className={`w-[3px] rounded-full ${w < week ? "bg-ink" : w === week ? "bg-accent" : "bg-line-2"}`}
                style={{ height: Math.round(6 + growthAtWeek(w) * 40) }}
              />
              <div className={`size-1 rounded-full ${SHOT_WEEKS.has(w) ? (w < week ? "bg-ink" : w === week ? "bg-accent" : "bg-line-2") : "bg-transparent"}`} />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-[11px] text-ink-2">
          <span>Week 0</span>
          <span>Month 3</span>
          <span>Month 6</span>
          <span>Month 12</span>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        {cards.map((c) => (
          <div key={c.key} className="flex items-start gap-3 rounded-[18px] border border-line bg-surface px-4 py-3">
            <Icon name={c.icon} size={20} className={`mt-0.5 flex-none ${c.tone}`} />
            <div className="flex flex-col gap-0.5">
              <span className={`text-xs font-semibold tracking-[0.08em] ${c.key === "NORMAL NOW" ? "text-normal" : "text-ink-2"}`}>{c.key}</span>
              <span className="text-[15px] leading-snug">{c.text}</span>
            </div>
          </div>
        ))}
        <p className="text-center text-xs text-ink-2">Your clinic&apos;s instructions come first.</p>
      </div>

      <div className="mt-auto flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onCamera}
          tabIndex={onCamera ? 0 : -1}
          className="flex h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-accent text-[17px] font-semibold text-white"
        >
          <Icon name="camera" size={20} />
          {shotLabel(day)}
        </button>
        <nav className="flex justify-around border-t border-line pt-1.5 text-[11px]" aria-label="App">
          <span className="flex flex-col items-center gap-0.5 px-3 py-1.5 font-semibold">
            <Icon name="info" size={20} />
            Today
          </span>
          <button type="button" onClick={onPhotos} tabIndex={onPhotos ? 0 : -1} className="flex flex-col items-center gap-0.5 px-3 py-1.5 text-ink-2">
            <Icon name="camera" size={20} />
            Photos
          </button>
          <button type="button" onClick={onNormal} tabIndex={onNormal ? 0 : -1} className="flex flex-col items-center gap-0.5 px-3 py-1.5 text-ink-2">
            <Icon name="flag" size={20} />
            Is this normal?
          </button>
        </nav>
      </div>
    </div>
  );
}

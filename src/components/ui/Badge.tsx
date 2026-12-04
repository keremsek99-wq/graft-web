type Tone = "neutral" | "normal" | "flag" | "ink" | "muted";

const TONES: Record<Tone, string> = {
  neutral: "border-line bg-paper-2 text-ink",
  normal: "border-normal/40 bg-normal-tint text-normal",
  flag: "border-flag/40 bg-flag-tint text-flag",
  ink: "border-ink bg-ink text-paper",
  muted: "border-line bg-transparent text-ink-2",
};

export function Badge({ tone = "neutral", children, className = "" }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}

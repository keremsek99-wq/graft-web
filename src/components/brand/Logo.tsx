type MarkProps = { size?: number; tone?: "ink" | "paper"; className?: string; title?: string };

/** The "Kemer" mark: the ghost of the previous photo behind today's frame. */
export function Mark({ size = 28, tone = "ink", className, title }: MarkProps) {
  const front = tone === "ink" ? "var(--ink)" : "var(--paper)";
  const ghost = tone === "ink" ? "#9C978D" : "rgba(245,242,236,0.55)";
  const stroke = size <= 24 ? 5 : 3.4;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d="M10 52V28a18 18 0 0 1 36 0v24z" fill="none" stroke={ghost} strokeWidth={stroke} strokeLinejoin="round" />
      <path d="M18 58V34a18 18 0 0 1 36 0v24z" fill={front} />
    </svg>
  );
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Mark size={size} />
      <span className="font-serif text-[1.65em] leading-none font-[560] tracking-[-0.03em]">graft</span>
    </span>
  );
}

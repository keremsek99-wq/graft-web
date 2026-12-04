import type { CSSProperties, ReactNode } from "react";

/** A 390×844 phone canvas, scaled to fit. The accent is passed down as --accent. */
export function PhoneFrame({
  children,
  scale = 1,
  accent,
  dark = false,
  label,
}: {
  children: ReactNode;
  scale?: number;
  accent?: string;
  dark?: boolean;
  label?: string;
}) {
  const vars = (accent ? { "--accent": accent } : {}) as CSSProperties;
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      className="relative flex-none overflow-hidden rounded-[44px] border-[6px] border-ink shadow-[0_24px_60px_-30px_rgba(26,25,22,0.45)]"
      style={{ width: 390 * scale + 12, height: 844 * scale + 12 }}
    >
      <div
        className={`absolute top-0 left-0 h-[844px] w-[390px] origin-top-left ${dark ? "bg-[#121211] text-[#EDEAE3]" : "bg-paper text-ink"}`}
        style={{ transform: `scale(${scale})`, ...vars }}
      >
        {children}
      </div>
    </div>
  );
}

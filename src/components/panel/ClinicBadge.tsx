import type { Clinic } from "@/lib/domain/types";

export function ClinicBadge({ clinic }: { clinic: Clinic }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-3 py-2.5">
      <span
        aria-hidden
        className="flex size-9 flex-none items-center justify-center rounded-[10px] border border-line bg-paper-2 text-xs font-semibold text-ink-2"
      >
        {clinic.initials}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-semibold">{clinic.name}</span>
        <span className="text-xs text-ink-2">
          with <span className="font-serif font-semibold text-ink">graft</span>
        </span>
      </span>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALES } from "@/lib/i18n";

/** Swaps the first path segment between locales, keeping the rest of the URL. */
export function LanguageSwitch({ label }: { label: string }) {
  const pathname = usePathname() ?? "/tr";
  const parts = pathname.split("/");
  const current = parts[1];
  return (
    <nav aria-label={label} className="flex items-center gap-1 rounded-full border border-line bg-paper-2 p-1 text-[13px] font-semibold">
      {LOCALES.map((l) => {
        const href = ["", l, ...parts.slice(2)].join("/") || `/${l}`;
        const active = l === current;
        return (
          <Link
            key={l}
            href={href}
            aria-current={active ? "true" : undefined}
            className={`rounded-full px-3 py-1 uppercase ${active ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}
          >
            {l}
          </Link>
        );
      })}
    </nav>
  );
}

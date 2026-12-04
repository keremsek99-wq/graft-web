"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";

type Item = { href: string; label: string; icon: IconName };

export function NavLinks({ items, demoHref, demoLabel }: { items: Item[]; demoHref: string; demoLabel: string }) {
  const pathname = usePathname() ?? "";
  return (
    <nav aria-label="Panel" className="-mx-1 flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {items.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-none items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] ${
              active ? "bg-ink font-semibold text-paper" : "text-ink hover:bg-line/60"
            }`}
          >
            <Icon name={item.icon} size={18} />
            {item.label}
          </Link>
        );
      })}
      <Link
        href={demoHref}
        className="flex flex-none items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] text-ink-2 hover:bg-line/60 hover:text-ink lg:mt-3 lg:border-t lg:border-line lg:pt-4"
      >
        <Icon name="phone" size={18} />
        {demoLabel}
      </Link>
    </nav>
  );
}

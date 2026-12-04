import type { Metadata, Viewport } from "next";
import { LOCALES } from "@/lib/i18n";
import { getLocale } from "./i18n";
import "../globals.css";

export async function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export const metadata: Metadata = {
  title: { default: "GRAFT", template: "%s · GRAFT" },
  description: "Saç ekimi kliniklerinin hastalarına verdiği 12 aylık iyileşme uygulaması.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#F5F2EC",
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className="h-full">
      <body className="min-h-full bg-paper text-ink">{children}</body>
    </html>
  );
}

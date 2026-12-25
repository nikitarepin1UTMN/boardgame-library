import type { Metadata, Viewport } from "next";
import { Dela_Gothic_One, Sofia_Sans_Semi_Condensed } from "next/font/google";
import Link from "next/link";
import { SectionLink } from "@/components/section-link";
import "./globals.css";

const display = Dela_Gothic_One({
  weight: "400",
  subsets: ["latin", "cyrillic"],
  variable: "--font-display",
});
const text = Sofia_Sans_Semi_Condensed({
  subsets: ["latin", "cyrillic"],
  variable: "--font-text",
});

export const metadata: Metadata = {
  title: {
    default: "Библиотека настольных игр клуба",
    template: "%s | Библиотека настольных игр",
  },
  icons: "/icon.svg",
  description:
    "Какие настольные игры есть в клубе, какие можно взять домой сейчас и когда вернутся остальные.",
};

export const viewport: Viewport = { themeColor: "#EEF2F6", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${display.variable} ${text.variable}`}>
      <body>
        <a className="skip" href="#main">
          К содержанию
        </a>
        <header className="site-header wrap">
          <Link href="/" className="site-name">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.svg" alt="" width={34} height={34} />
            Библиотека настольных игр
          </Link>
          <SectionLink />
        </header>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
      </body>
    </html>
  );
}

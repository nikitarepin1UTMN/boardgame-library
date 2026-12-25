import type { Metadata, Viewport } from "next";
import { Dela_Gothic_One, Golos_Text } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const display = Dela_Gothic_One({
  weight: "400",
  subsets: ["latin", "cyrillic"],
  variable: "--font-display",
});
const text = Golos_Text({
  subsets: ["latin", "cyrillic"],
  variable: "--font-text",
});

export const metadata: Metadata = {
  title: {
    default: "Библиотека настольных игр клуба",
    template: "%s | Библиотека настольных игр",
  },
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
            Библиотека настольных игр
          </Link>
          <Link href="/desk" className="site-link">
            Для дежурного
          </Link>
        </header>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
      </body>
    </html>
  );
}

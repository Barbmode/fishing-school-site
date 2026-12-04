import type { Metadata } from "next";
import { Inter } from "next/font/google";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SiteNotice } from "@/components/site-notice";
import { content } from "@/content";
import "./globals.css";

// Every page is built ahead of time. The build fails if one would need a server.
export const ensureStatic = "navigation";

// The one typeface. A stand-in until the brand is chosen; see globals.css.
const standIn = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-stand-in",
});

export function generateMetadata(): Metadata {
  const { schoolName, description, hideFromSearch } = content.siteSettings();
  return {
    title: schoolName,
    description,
    // Until launch, every page asks search engines not to list it.
    robots: hideFromSearch ? { index: false, follow: false } : undefined,
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={standIn.variable}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:block focus:bg-ink focus:px-gutter focus:py-snug focus:font-bold focus:text-ground"
        >
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="focus:outline-hidden">
          <SiteNotice />
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}

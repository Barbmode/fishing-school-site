import type { Metadata } from "next";
import { Archivo } from "next/font/google";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SiteNotice } from "@/components/site-notice";
import { content } from "@/content";
import { fullAddress, hiddenFromSearch } from "@/page-metadata";
import "./globals.css";

// Every page is built ahead of time. The build fails if one would need a server.
export const ensureStatic = "navigation";

// The one typeface, with its width axis for the wide headings; see globals.css.
const archivo = Archivo({
  subsets: ["latin"],
  display: "swap",
  axes: ["wdth"],
  variable: "--font-archivo",
});

/**
 * What every page has unless it says otherwise. Each page gives its own
 * title, description and link preview (see src/page-metadata.ts).
 */
export function generateMetadata(): Metadata {
  const { schoolName, description } = content.siteSettings();
  return {
    metadataBase: fullAddress("/"),
    title: schoolName,
    description,
    // Until launch, and on every deploy preview, every page asks search
    // engines not to list it. So does the robots file (src/app/robots.ts).
    robots: hiddenFromSearch() ? { index: false, follow: false } : undefined,
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={archivo.variable}>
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

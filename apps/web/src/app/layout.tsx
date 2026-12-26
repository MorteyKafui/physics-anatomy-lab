import { colour } from "@pa/ui";
import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { preload } from "react-dom";
import "./globals.css";
import "./print.css";
import { KeepFocus } from "./keep-focus";
import { LiteMode } from "./lite-mode";
import { Offline } from "./offline";
import { SITE_NAME, SITE_URL } from "./site";

/** The three files every page draws with, asked for with the page itself (fonts.css). */
const FONTS = [
  new URL("../fonts/geist-core.woff2", import.meta.url),
  new URL("../fonts/geist-mono-core.woff2", import.meta.url),
  new URL("../fonts/bricolage-core.woff2", import.meta.url),
];

export const viewport: Viewport = { themeColor: colour.ink950 };

const DESCRIPTION =
  "Physics from first principles. Build real experiments, take your own readings, and get coached.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: DESCRIPTION,
  // Without a title here, a link to a lab screen shows that screen's own title in its preview.
  // Public pages give everything themselves (seo.tsx).
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_GB",
  },
  twitter: { card: "summary_large_image" },
  // Google may show a page's picture large beside its result.
  robots: { "max-image-preview": "large" },
  applicationName: SITE_NAME,
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "black" },
};

/**
 * Every page renders on its request, so it can carry that request's CSP nonce (src/proxy.ts and
 * docs/security/asvs-review-brief.md). The service worker still keeps every page for offline use.
 */
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  for (const { pathname } of FONTS)
    preload(pathname, { as: "font", type: "font/woff2", crossOrigin: "" });
  return (
    <html lang="en-GB" data-scroll-behavior="smooth">
      <body className="font-sans antialiased">
        {children}
        <Offline />
        <LiteMode />
        <KeepFocus />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import "@ibm/plex/css/ibm-plex.css";
import "./carbon.scss";
import "./globals.scss";
import { CarbonThemeProvider } from "@/components/theme-provider";
import { SITE_TITLE_BASE } from "../../../config/min-site.config";
import { frontpageStrings, htmlLang } from "@/i18n";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: SITE_TITLE_BASE,
  description: frontpageStrings.metadata.description,
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang={htmlLang} data-theme="g100" suppressHydrationWarning>
      <body data-theme="g100">
        <CarbonThemeProvider>
          {children}
        </CarbonThemeProvider>
      </body>
    </html>
  );
}

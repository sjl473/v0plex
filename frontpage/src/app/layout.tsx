import type { Metadata, Viewport } from "next";
import "@carbon/styles/css/styles.css";
import "@ibm/plex/css/ibm-plex.css";
import "./globals.css";
import { CarbonThemeProvider } from "@/components/ThemeProvider";
import { I18nProvider } from "@/i18n/I18nProvider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "v0plex — Article Index",
  description: "Browse all v0plex articles by category or tag.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <I18nProvider>
          <CarbonThemeProvider>
            {children}
          </CarbonThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}

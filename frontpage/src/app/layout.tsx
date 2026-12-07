import type { Metadata, Viewport } from "next";
import "@ibm/plex/css/ibm-plex.css";
import "./carbon.scss";
import "./globals.scss";
import { CarbonThemeProvider } from "@/components/theme-provider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "V0PLEX",
  description: "A Markdown documentation site generator with independent category sites.",
  icons: {
    icon: "/v0plex_avatar.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="g100" suppressHydrationWarning>
      <body data-theme="g100">
        <CarbonThemeProvider>
          {children}
        </CarbonThemeProvider>
      </body>
    </html>
  );
}

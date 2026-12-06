import type { Metadata, Viewport } from "next";
import "@ibm/plex/css/ibm-plex.css";
import "./carbon.scss";
import "./globals.css";
import { CarbonThemeProvider } from "@/components/theme-provider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "CLPM-WIKI",
  description: "信贷相关知识速查网站",
  icons: {
    icon: "/eximbank-rect.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh">
      <body>
        <CarbonThemeProvider>
          {children}
        </CarbonThemeProvider>
      </body>
    </html>
  );
}

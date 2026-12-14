import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { ToastRegion } from "@ui-sdk/react/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "Are Man United going down?",
  description: "Man United's Premier League relegation odds, measured against 31 seasons of history.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#000000" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={[GeistSans, GeistMono].map((f) => f.variable).join(" ")}>
      <body>
        {children}
        <ToastRegion side="bottom" align="center" />
      </body>
    </html>
  );
}

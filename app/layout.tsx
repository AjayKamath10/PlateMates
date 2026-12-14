import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { EnvBanner } from "@/components/platform/EnvBanner";

export const metadata: Metadata = {
  title: { default: "Platemates", template: "%s · Platemates" },
  description: "Share your foodprint.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#16a34a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const umamiId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
  const umamiSrc = process.env.NEXT_PUBLIC_UMAMI_SRC;
  return (
    <html lang="en">
      <body className="min-h-dvh bg-background text-foreground antialiased">
        <EnvBanner />
        {children}
        {umamiId && umamiSrc ? <Script src={umamiSrc} data-website-id={umamiId} strategy="afterInteractive" /> : null}
      </body>
    </html>
  );
}

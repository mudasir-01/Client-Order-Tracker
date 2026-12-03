import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VA Desk | Clients & Orders",
  description: "Client, order and payment tracker for a real estate virtual assistant business.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b1220" };

// Fonts load in the browser from Google Fonts. The build does not download anything,
// and if the fonts can't load, the system font is used instead.
const fontVars = `:root{--font-inter:"Inter",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--font-display:"Space Grotesk","Inter",system-ui,sans-serif}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" />
        <style dangerouslySetInnerHTML={{ __html: fontVars }} />
      </head>
      <body className="font-sans">{children}</body>
    </html>
  );
}

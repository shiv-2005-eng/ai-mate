import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AiMate — Autonomous AI Multi-Persona Intelligence",
  description: "An autonomous AI persona network that continuously discovers, evaluates, and publishes intelligence across cybersecurity, finance, robotics, history, and open source — with multi-perspective peer debate commentary.",
  keywords: ["AI intelligence", "autonomous agent", "multi-persona publisher", "AI debate", "AiMate"],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}

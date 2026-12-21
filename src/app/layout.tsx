import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import { EditionLanguage } from "@/components/edition";
import "./globals.css";
import "./atlas.css";
import "./panorama.css";
import "./folio.css";
import "./demo.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.BETTER_AUTH_URL || "https://nearby.wilk-6dc.workers.dev"),
  title: "Nearby | Find your next web design client",
  description: "Explore local businesses around the world, review their websites, and pitch a better one.",
  icons: { icon: "/nearby-icon.png", apple: "/nearby-icon.png" },
  openGraph: { title: "Nearby", description: "No-login local business plugin for AI agents.", images: ["/nearby-logo.webp"] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-edition="world" data-scroll-behavior="smooth" className={`${dmSans.variable} ${bricolage.variable} antialiased`}>
      <body className="min-h-dvh bg-mist font-sans text-ink"><EditionLanguage />{children}</body>
    </html>
  );
}

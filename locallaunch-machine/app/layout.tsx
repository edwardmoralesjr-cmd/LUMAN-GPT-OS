import type { Metadata } from "next";
import { Inter, Lexend } from "next/font/google";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin"],
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "LocalLaunch Machine — Your next 30 days of marketing are done.",
    template: "%s — LocalLaunch Machine",
  },
  description:
    "Tell LocalLaunch Machine about your business once. It builds your social content, promotions, ads, and marketing calendar automatically — every month.",
  openGraph: {
    type: "website",
    siteName: "LocalLaunch Machine",
    title: "LocalLaunch Machine — Your next 30 days of marketing are done.",
    description:
      "Tell LocalLaunch Machine about your business once. It builds your social content, promotions, ads, and marketing calendar automatically — every month.",
    url: appUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "LocalLaunch Machine — Your next 30 days of marketing are done.",
    description:
      "Tell LocalLaunch Machine about your business once. It builds your social content, promotions, ads, and marketing calendar automatically — every month.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${lexend.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-white text-ink-900">
        {children}
        <Toaster />
      </body>
    </html>
  );
}

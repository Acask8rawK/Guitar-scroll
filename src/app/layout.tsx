import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SmoothScrollProvider } from "@/components/providers/smooth-scroll-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://guitar-scroll.vercel.app/"),
  alternates: {
    canonical: "/",
  },
  title: {
    default: "Aster One — Every note begins within",
    template: "%s · Aster Instruments",
  },
  description:
    "Explore the Aster One acoustic guitar from the inside out—240 moments revealing an instrument shaped for resonance.",
  applicationName: "Aster Instruments",
  keywords: [
    "acoustic guitar",
    "guitar craftsmanship",
    "Aster One",
    "luthiery",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    title: "Aster One — Every note begins within",
    description:
      "A 240-frame exploration of an acoustic guitar shaped from the inside out.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Aster One — Every note begins within",
    description:
      "A 240-frame exploration of an acoustic guitar shaped from the inside out.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f4f2ed",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
      </body>
    </html>
  );
}

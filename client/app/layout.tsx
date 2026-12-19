
import type { Metadata } from "next";
import {
  Plus_Jakarta_Sans,
  Inter,
  JetBrains_Mono,
} from "next/font/google";

import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import RecyclingAIButton from "@/components/recycling-ai-button";
import { Toaster } from "sonner";

import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "EcoCycle | Smart Waste Collection & Recycling",
    template: "%s | EcoCycle",
  },
  description:
    "Schedule waste collection, track recycling progress, and build a cleaner, greener community with EcoCycle.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${inter.variable} ${jetBrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Navbar />

        <main className="flex-1">{children}</main>

        <Footer />

        <RecyclingAIButton />

        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}

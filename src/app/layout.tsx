import type { Metadata } from "next";
import { Inter, Fraunces } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";
import { Providers } from "@/components/providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Wrapped — Turn your year into a story",
  description:
    "Make someone feel something in 60 seconds. Wrapped turns your photos, videos, music, and words into a beautiful story-style experience, then sends it through a link.",
  keywords: ["wrapped", "year in review", "story", "time capsule", "gift", "occasions"],
  authors: [{ name: "Wrapped" }],
  openGraph: {
    title: "Wrapped — Turn your year into a story",
    description:
      "Make someone feel something in 60 seconds. Build a beautiful story-style wrapped of your year, then send it through a link.",
    siteName: "Wrapped",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Wrapped — Turn your year into a story",
    description:
      "Make someone feel something in 60 seconds. Build a beautiful story-style wrapped of your year, then send it through a link.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${fraunces.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider>
          <Providers>
            {children}
            <Toaster />
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}

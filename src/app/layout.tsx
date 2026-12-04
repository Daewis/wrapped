import type { Metadata, Viewport } from "next";
import { Inter, Fraunces } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";
import { Providers } from "@/components/providers";
import { PwaProvider } from "@/components/pwa/pwa-provider";
import { PageTransition } from "@/components/common/page-transition";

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
  manifest: "/manifest.json",
  applicationName: "Wrapped",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Wrapped",
  },
  icons: {
    icon: [
      { url: "/icons/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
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

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0B0B14" },
    { media: "(prefers-color-scheme: light)", color: "#FBFAF7" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
          <PwaProvider>
            <Providers>
              <PageTransition>{children}</PageTransition>
              <Toaster />
            </Providers>
          </PwaProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

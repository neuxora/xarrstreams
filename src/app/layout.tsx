import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { Providers } from "@/components/layout/Providers";
import { Navbar } from "@/components/layout/Navbar";
import { ScrollProgressBar } from "@/components/layout/ScrollProgressBar";
import { CommandSearch } from "@/components/layout/CommandSearch";
import { Footer } from "@/components/layout/Footer";
import { BackToTopButton } from "@/components/layout/BackToTopButton";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://xarrstreams.neuxie.my.id"
  ),
  title: {
    default: "XarrStreams — Watch & Download Movies, TV Shows & Anime",
    template: "%s | XarrStreams",
  },
  description:
    "Editorial OTT streaming and download discovery platform for movies, TV series, and anime powered by TMDB and AniList.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-32-transparent.png", type: "image/png", sizes: "32x32" },
    ],
    apple: "/icon-192-transparent.png",
  },
  openGraph: {
    title: "XarrStreams — Watch & Download Movies, TV Shows & Anime",
    description:
      "Stream and discover trending films, series, and seasonal anime in a calm cinema-first interface.",
    images: [{ url: "/logo-full.jpg", width: 1200, height: 630, alt: "XarrStreams" }],
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${spaceGrotesk.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://embed.vidrift.net" />
        <link rel="preconnect" href="https://bingeapi.st" />
        <link rel="preconnect" href="https://vidly.pro" />
        <link rel="preconnect" href="https://image.tmdb.org" />
        <link rel="preconnect" href="https://s4.anilist.co" />
      </head>
      <body className="min-h-screen bg-[#09090B] text-[#FAFAFA] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-[#F7F4EF] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#09090B]"
        >
          Skip to main content
        </a>
        <div aria-hidden="true" className="cinema-ambient">
          <div className="cinema-ambient-orb cinema-ambient-orb-1" />
          <div className="cinema-ambient-orb cinema-ambient-orb-2" />
          <div className="cinema-ambient-orb cinema-ambient-orb-3" />
        </div>
        <div aria-hidden="true" className="film-grain" />
        <svg
          aria-hidden="true"
          width="0"
          height="0"
          className="pointer-events-none fixed left-0 top-0 h-0 w-0 overflow-hidden"
        >
          <defs>
            <filter
              id="lg-lens-pill"
              x="-15%"
              y="-15%"
              width="130%"
              height="130%"
              colorInterpolationFilters="sRGB"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.015 0.03"
                numOctaves="2"
                seed="4"
                result="noise"
              />
              <feGaussianBlur in="noise" stdDeviation="2" result="blurred" />
              <feDisplacementMap
                in="SourceGraphic"
                in2="blurred"
                scale="6"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
        <Providers>
          <ScrollProgressBar />
          <Navbar />
          <CommandSearch />
          <main id="main-content" className="min-h-screen">
            {children}
          </main>
          <Footer />
          <BackToTopButton />
        </Providers>
      </body>
    </html>
  );
}

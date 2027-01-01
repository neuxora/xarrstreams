/// <reference types="vite/client" />
import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { Providers } from "@/components/layout/Providers";
import { Navbar } from "@/components/layout/Navbar";
import { ScrollProgressBar } from "@/components/layout/ScrollProgressBar";
import { CommandSearch } from "@/components/layout/CommandSearch";
import { Footer } from "@/components/layout/Footer";
import { BackToTopButton } from "@/components/layout/BackToTopButton";
import styles from "../styles.css?url";

const PRECONNECT = [
  "https://embed.vidrift.net",
  "https://bingeapi.st",
  "https://vidly.pro",
  "https://image.tmdb.org",
  "https://s4.anilist.co",
];

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "XarrStreams — Watch & Download Movies, TV Shows & Anime" },
      {
        name: "description",
        content:
          "Editorial OTT streaming and download discovery platform for movies, TV series, and anime powered by TMDB and AniList.",
      },
    ],
    links: [
      { rel: "stylesheet", href: styles },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "icon", href: "/favicon.ico" },
      { rel: "icon", href: "/favicon-32-transparent.png", type: "image/png", sizes: "32x32" },
      { rel: "apple-touch-icon", href: "/icon-192-transparent.png" },
      ...PRECONNECT.map((href) => ({ rel: "preconnect", href })),
    ],
  }),
  component: RootDocument,
});

function RootDocument() {
  return (
    <html lang="id">
      <head>
        <HeadContent />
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
            <Outlet />
          </main>
          <Footer />
          <BackToTopButton />
        </Providers>
        <Scripts />
      </body>
    </html>
  );
}

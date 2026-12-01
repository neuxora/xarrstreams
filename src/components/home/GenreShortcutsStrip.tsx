"use client";

import Link from "next/link";
import { Compass } from "lucide-react";
import { useI18n } from "@/components/layout/LanguageProvider";

const GENRE_SHORTCUTS = [
  { id: 28, idName: "Aksi", enName: "Action", accent: "#E11D48" },
  { id: 878, idName: "Sci-Fi", enName: "Sci-Fi", accent: "#38BDF8" },
  { id: 27, idName: "Horor", enName: "Horror", accent: "#F97316" },
  { id: 35, idName: "Komedi", enName: "Comedy", accent: "#FACC15" },
  { id: 18, idName: "Drama", enName: "Drama", accent: "#A855F7" },
  { id: 53, idName: "Thriller", enName: "Thriller", accent: "#EF4444" },
  { id: 16, idName: "Animasi", enName: "Animation", accent: "#34D399" },
  { id: 10749, idName: "Romansa", enName: "Romance", accent: "#F472B6" },
  { id: 14, idName: "Fantasi", enName: "Fantasy", accent: "#818CF8" },
  { id: 9648, idName: "Misteri", enName: "Mystery", accent: "#2DD4BF" },
];

export function GenreShortcutsStrip() {
  const { locale } = useI18n();

  return (
    <section
      aria-label={locale === "id" ? "Genre Populer" : "Popular Genres"}
      className="space-y-4 px-4 sm:px-8"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#FAFAFA] sm:text-xl">
            {locale === "id" ? "Genre Populer" : "Popular Genres"}
          </h2>
        </div>

        <Link
          href="/discover"
          prefetch={false}
          className="text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
        >
          {locale === "id" ? "Lihat semua" : "Browse all"}
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 lg:grid-cols-10">
        {GENRE_SHORTCUTS.map((genre) => {
          const label = locale === "id" ? genre.idName : genre.enName;
          return (
            <Link
              key={genre.id}
              href={`/discover?genre=${genre.id}`}
              prefetch={false}
              className="group relative flex min-h-[56px] items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121215] px-3 py-3 text-center transition-colors hover:border-white/25 hover:bg-[#17171B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 opacity-60 transition-opacity group-hover:opacity-100"
                style={{ backgroundColor: genre.accent }}
              />
              <span className="font-display text-xs font-semibold text-[#FAFAFA]">
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

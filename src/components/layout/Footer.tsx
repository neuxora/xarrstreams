"use client";

import Link from "next/link";
import { useI18n } from "@/components/layout/LanguageProvider";

export function Footer() {
  const { t } = useI18n();

  return (
    <footer className="border-t border-white/[0.1] bg-[#07080B]/60 pb-28 pt-10 text-xs text-[#A1A1AA] backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <img
              src="/icon-192-transparent.png"
              alt="XarrStreams"
              width={20}
              height={20}
              className="h-5 w-5 rounded object-contain"
            />
            <span className="font-display text-sm font-semibold text-[#FAFAFA]">
              XarrStreams
            </span>
          </div>
          <p className="max-w-xl leading-relaxed">{t.footer.disclaimer}</p>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <Link
            href="/movies"
            prefetch={false}
            className="hover:text-[#FAFAFA] transition-colors"
          >
            {t.footer.movies}
          </Link>
          <Link
            href="/tv"
            prefetch={false}
            className="hover:text-[#FAFAFA] transition-colors"
          >
            {t.footer.tvShows}
          </Link>
          <Link
            href="/anime"
            prefetch={false}
            className="hover:text-[#FAFAFA] transition-colors"
          >
            {t.footer.animeHub}
          </Link>
          <Link
            href="/my-list"
            prefetch={false}
            className="hover:text-[#FAFAFA] transition-colors"
          >
            {t.footer.myList}
          </Link>
          <Link
            href="/leaderboard"
            prefetch={false}
            className="hover:text-[#FAFAFA] transition-colors"
          >
            {t.profile.leaderboardLabel}
          </Link>
          <Link
            href="/dmca"
            prefetch={false}
            className="hover:text-[#FAFAFA] transition-colors"
          >
            {t.footer.dmca}
          </Link>
        </div>
      </div>
    </footer>
  );
}

"use client";

import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { useI18n } from "@/components/layout/LanguageProvider";

export function CatalogHeader({
  kind,
}: {
  kind: "movies" | "tv" | "discover";
}) {
  const { t } = useI18n();
  const title =
    kind === "movies"
      ? t.catalog.moviesTitle
      : kind === "tv"
      ? t.catalog.tvTitle
      : t.catalog.discoverTitle;
  const desc =
    kind === "movies"
      ? t.catalog.moviesDesc
      : kind === "tv"
      ? t.catalog.tvDesc
      : t.catalog.discoverDesc;

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#FAFAFA]">
          {title}
        </h1>
        <p className="text-sm text-[#A1A1AA]">{desc}</p>
      </div>

      <Link
        href="/upcoming"
        prefetch={false}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/10 bg-[#121215] px-4 text-xs font-medium text-[#FAFAFA] transition-colors hover:bg-white/10"
      >
        <CalendarDays className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
        {t.catalog.releaseCalendar}
      </Link>
    </div>
  );
}

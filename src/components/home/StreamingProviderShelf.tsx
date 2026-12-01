"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight, Tv } from "lucide-react";
import { MediaCarousel } from "@/components/home/MediaCarousel";
import { useI18n } from "@/components/layout/LanguageProvider";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types/media";

interface ProviderOption {
  slug: string;
  name: string;
  providerId: string;
  accent: string;
}

const PROVIDER_OPTIONS: ProviderOption[] = [
  { slug: "netflix", name: "Netflix", providerId: "8", accent: "#E50914" },
  {
    slug: "prime-video",
    name: "Prime Video",
    providerId: "9|119",
    accent: "#00A8E1",
  },
  { slug: "disney-plus", name: "Disney+", providerId: "337", accent: "#38BDF8" },
  { slug: "apple-tv", name: "Apple TV+", providerId: "350", accent: "#F7F4EF" },
  { slug: "hbo-max", name: "HBO Max", providerId: "1899", accent: "#A855F7" },
  {
    slug: "paramount-plus",
    name: "Paramount+",
    providerId: "531",
    accent: "#60A5FA",
  },
];

interface StreamingProviderShelfProps {
  initialByProvider: Record<string, MediaItem[]>;
}

export function StreamingProviderShelf({
  initialByProvider,
}: StreamingProviderShelfProps) {
  const { locale } = useI18n();
  const [activeSlug, setActiveSlug] = React.useState("netflix");
  const [cache, setCache] =
    React.useState<Record<string, MediaItem[]>>(initialByProvider);
  const [loadingSlug, setLoadingSlug] = React.useState<string | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const activeProvider =
    PROVIDER_OPTIONS.find((p) => p.slug === activeSlug) || PROVIDER_OPTIONS[0];
  const activeItems = cache[activeProvider.slug] || [];
  const isLoading = loadingSlug === activeProvider.slug && activeItems.length === 0;

  const handleSelectProvider = async (option: ProviderOption) => {
    setActiveSlug(option.slug);
    if (cache[option.slug] && cache[option.slug].length > 0) {
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoadingSlug(option.slug);

    try {
      const params = new URLSearchParams({
        mediaType: "movie",
        provider: option.providerId,
        sortBy: "popularity.desc",
        page: "1",
      });
      const res = await fetch(`/api/discover?${params.toString()}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error("Failed to load provider catalog");
      const data = (await res.json()) as { results?: MediaItem[] };
      const nextItems = Array.isArray(data.results)
        ? data.results.slice(0, 16)
        : [];
      if (!controller.signal.aborted) {
        setCache((prev) => ({ ...prev, [option.slug]: nextItems }));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    } finally {
      if (!controller.signal.aborted) {
        setLoadingSlug(null);
      }
    }
  };

  return (
    <section
      aria-label={
        locale === "id"
          ? "Pilihan Platform Streaming"
          : "Streaming Service Spotlight"
      }
      className="space-y-3"
    >
      <div className="flex flex-col justify-between gap-3 px-4 sm:flex-row sm:items-center sm:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <Tv className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
          <span className="font-display text-sm font-semibold text-[#A1A1AA]">
            {locale === "id" ? "Hanya di" : "Only on"}
          </span>
          <div
            role="tablist"
            aria-label="Streaming platforms"
            className="flex flex-wrap items-center gap-1.5"
          >
            {PROVIDER_OPTIONS.map((option) => {
              const selected = option.slug === activeProvider.slug;
              return (
                <button
                  key={option.slug}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => void handleSelectProvider(option)}
                  className={cn(
                    "min-h-[34px] cursor-pointer rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]",
                    selected
                      ? "border-[#F7F4EF] bg-[#F7F4EF] text-[#09090B]"
                      : "border-white/[0.1] bg-[#121215] text-[#A1A1AA] hover:border-white/25 hover:text-[#FAFAFA]"
                  )}
                >
                  {option.name}
                </button>
              );
            })}
          </div>
        </div>

        <Link
          href={`/hub/${activeProvider.slug}`}
          prefetch={false}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
        >
          {locale === "id"
            ? `Lihat semua di ${activeProvider.name}`
            : `All on ${activeProvider.name}`}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <MediaCarousel
        title={activeProvider.name}
        items={activeItems}
        loading={isLoading}
      />
    </section>
  );
}

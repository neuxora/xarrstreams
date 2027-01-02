import * as React from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { useI18n } from "@/components/layout/LanguageProvider";
import { InfiniteScrollSentinel } from "@/components/media/InfiniteScrollSentinel";
import { QuickPreviewSheet } from "@/components/media/QuickPreviewSheet";
import { WordSelect } from "@/components/media/WordSelect";
import { Button } from "@/components/ui/button";
import Link from "@/components/ui/link";
import {
  COUNTRY_OPTIONS,
  DEFAULT_FILTERS,
  type DiscoverFilters,
  fetchDiscoverPage,
  FILTER_KEYS,
  getYearOptions,
  MAX_PAGE,
  readFilters,
  uniqueByKey,
} from "@/lib/discover-client";
import { GENRE_WORDS, listHeading, SENTENCE_SORTS } from "@/lib/discover-sentence";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types/media";

const DEFAULT_KEY = JSON.stringify(DEFAULT_FILTERS);
const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);

interface CatalogWallProps {
  mediaType: "movie" | "tv";
  genres: { id: number; name: string }[];
  popular: MediaItem[];
}

/** Halaman /movies dan /tv: genre sebagai kolom tulisan besar, sisanya dinding poster. */
export function CatalogWall({ mediaType, genres, popular }: CatalogWallProps) {
  const { locale, t } = useI18n();
  const c = t.catalog;
  const [filters, setFilters] = React.useState(DEFAULT_FILTERS);
  const [items, setItems] = React.useState(popular);
  const [shownKey, setShownKey] = React.useState(DEFAULT_KEY);
  const [page, setPage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(popular.length > 0);
  const [loading, setLoading] = React.useState(false);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);
  const [preview, setPreview] = React.useState<MediaItem | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const requestRef = React.useRef<AbortController | null>(null);
  const genresRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(
    () => setFilters(readFilters(new URLSearchParams(window.location.search))),
    []
  );

  React.useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    requestRef.current = controller;
    const key = JSON.stringify(filters);
    const show = (next: MediaItem[]) => {
      setItems(uniqueByKey(next));
      setShownKey(key);
      setHasMore(next.length > 0);
      setLoading(false);
    };
    setPage(1);
    setLoadingMore(false);
    setFailed(false);

    if (key === DEFAULT_KEY && popular.length > 0) {
      show(popular);
    } else {
      setLoading(true);
      fetchDiscoverPage(mediaType, filters, 1, signal)
        .then((next) => {
          if (signal.aborted) return;
          // Katalog tanpa saringan pasti ada isinya; kosong berarti sumbernya gagal.
          if (next.length === 0 && key === DEFAULT_KEY) throw new Error("empty catalog");
          show(next);
        })
        .catch(() => {
          if (signal.aborted) return;
          show([]);
          setFailed(true);
        });
    }
    return () => controller.abort();
  }, [filters, mediaType, popular, attempt]);

  // Genre dari tautan bisa berada di luar bagian kolom yang terlihat.
  React.useEffect(() => {
    const box = genresRef.current;
    const active = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!box || !active) return;
    const view = box.getBoundingClientRect();
    const rect = active.getBoundingClientRect();
    if (rect.left < view.left || rect.right > view.right) {
      box.scrollLeft += rect.left - view.left - 16;
    }
    if (rect.top < view.top || rect.bottom > view.bottom) {
      box.scrollTop += rect.top - view.top - 16;
    }
  }, [filters.genre]);

  const loadMore = async () => {
    const signal = requestRef.current?.signal;
    if (!signal || signal.aborted || loading || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const next = await fetchDiscoverPage(mediaType, filters, page + 1, signal);
      if (signal.aborted) return;
      setItems((prev) => uniqueByKey([...prev, ...next]));
      setPage(page + 1);
      setHasMore(next.length > 0 && page + 1 < MAX_PAGE);
    } catch {
      if (!signal.aborted) setHasMore(false);
    } finally {
      if (!signal.aborted) setLoadingMore(false);
    }
  };

  const update = (patch: Partial<DiscoverFilters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    const params = new URLSearchParams();
    for (const key of FILTER_KEYS) {
      if (next[key] !== DEFAULT_FILTERS[key]) params.set(key, next[key]);
    }
    const qs = params.toString();
    const { pathname } = window.location;
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const genreWord = (id: string) => GENRE_WORDS[mediaType][id]?.[locale];
  const genreRows = [
    ["all", c.allGenres],
    ...genres
      .map(({ id, name }) => [
        String(id),
        locale === "id" ? capitalize(genreWord(String(id)) ?? name) : name,
      ])
      .sort((a, b) => a[1].localeCompare(b[1], locale)),
  ];
  const countries = COUNTRY_OPTIONS.map(
    ({ code, idLabel, enLabel }) =>
      [code, locale === "id" ? idLabel : enLabel] as const
  );
  const rows = [
    {
      key: "year",
      label: c.slotYear,
      options: [["all", c.allYears], ...getYearOptions().map((y) => [y, y] as const)],
    },
    {
      key: "country",
      label: c.slotCountry,
      options: [["all", c.allCountries], ...countries],
    },
    {
      key: "rating",
      label: c.slotRating,
      options: [
        ["0", c.anyRating],
        ["6", c.rating6],
        ["7", c.rating7],
        ["8", c.rating8],
      ],
    },
    {
      key: "sort",
      label: c.slotSort,
      options: [c.mostPopular, c.highestRated, c.newestReleases].map(
        (text, i) => [SENTENCE_SORTS[i], text] as const
      ),
    },
  ] satisfies {
    key: keyof DiscoverFilters;
    label: string;
    options: (readonly [string, string])[];
  }[];

  const heading = listHeading(locale, {
    type: mediaType === "movie" ? c.wordMovie : c.wordTv,
    genre:
      genreWord(filters.genre) ??
      genres.find(({ id }) => String(id) === filters.genre)?.name,
    country: countries.find(([code]) => code === filters.country)?.[1],
  });

  return (
    <div className="catalog">
      <aside className="catalog-side">
        <div
          ref={genresRef}
          role="group"
          aria-label={c.slotGenre}
          className="catalog-genres no-scrollbar"
          style={{ "--n": genreRows.length } as React.CSSProperties}
        >
          {genreRows.map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filters.genre === id}
              onClick={() => update({ genre: id })}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="catalog-filters no-scrollbar">
          {rows.map(({ key, label, options }) => (
            <WordSelect
              key={key}
              label={label}
              value={filters[key]}
              options={options}
              onChange={(value) => update({ [key]: value })}
              className="catalog-row"
            >
              <span className="catalog-row-label">{label}</span>
              <ChevronDown className="order-last h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            </WordSelect>
          ))}
          <Link href="/upcoming" className="catalog-row">
            {c.releaseCalendar}
            <CalendarDays className="h-4 w-4 shrink-0 lg:ml-auto" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </aside>

      <section className="min-w-0 pb-28" aria-busy={loading}>
        <h1 className="sr-only font-display font-bold tracking-tight text-[#FAFAFA] lg:not-sr-only lg:flex lg:pb-4 lg:pt-[76px] lg:text-2xl">
          <span className="lg:truncate">{heading}</span>
        </h1>

        {items.length > 0 ? (
          <ul
            key={shownKey}
            className={cn(
              "catalog-wall transition-[filter]",
              loading && "brightness-50"
            )}
          >
            {items.map((item, index) => (
              <li
                key={item.key}
                className="deal-in min-w-0"
                style={{ "--i": index % 20 } as React.CSSProperties}
              >
                <button
                  type="button"
                  aria-label={[item.title, item.year].filter(Boolean).join(", ")}
                  onClick={() => {
                    setPreview(item);
                    setPreviewOpen(true);
                  }}
                  className="catalog-poster"
                >
                  {item.posterUrl ? (
                    <img
                      src={item.posterUrl}
                      alt=""
                      width={500}
                      height={750}
                      loading={index < 10 ? undefined : "lazy"}
                      fetchPriority={index === 0 ? "high" : undefined}
                    />
                  ) : (
                    <span className="grid h-full place-items-center p-3 text-center text-sm font-semibold text-[#D4D4D8]">
                      {item.title}
                    </span>
                  )}
                  <span className="catalog-caption" aria-hidden="true">
                    {item.title}
                    <small>
                      {[item.year, item.rating > 0 ? `rating ${item.rating}` : ""]
                        .filter(Boolean)
                        .join(", ")}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div
            role="status"
            className="flex min-h-[50svh] flex-col items-center justify-center gap-4 px-6 text-center text-[#D4D4D8]"
          >
            <p>{loading ? t.anime.loading : failed ? c.wallFailed : c.emptyMessage}</p>
            {failed && !loading && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => setAttempt((n) => n + 1)}
              >
                {t.anime.tryAgain}
              </Button>
            )}
          </div>
        )}

        {hasMore && !loading && (
          <InfiniteScrollSentinel
            enabled={hasMore}
            loading={loadingMore}
            onLoadMore={loadMore}
            rootMargin="600px 0px"
            className="flex justify-center pt-8"
          >
            <Button
              type="button"
              variant="secondary"
              disabled={loadingMore}
              onClick={() => void loadMore()}
            >
              {loadingMore ? t.anime.loading : t.anime.loadMore}
            </Button>
          </InfiniteScrollSentinel>
        )}
      </section>

      <QuickPreviewSheet
        item={preview}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
      />
    </div>
  );
}

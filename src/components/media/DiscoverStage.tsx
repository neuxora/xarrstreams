import * as React from "react";
import { CalendarDays, Info, Play, Search } from "lucide-react";
import { NetworkHubsStrip } from "@/components/home/NetworkHubsStrip";
import { getWatchHref } from "@/components/layout/CommandSearch";
import { useI18n } from "@/components/layout/LanguageProvider";
import { InfiniteScrollSentinel } from "@/components/media/InfiniteScrollSentinel";
import { PosterReel, REEL_START } from "@/components/media/PosterReel";
import { QuickPreviewSheet } from "@/components/media/QuickPreviewSheet";
import { WordSelect } from "@/components/media/WordSelect";
import { Button } from "@/components/ui/button";
import Link from "@/components/ui/link";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getBackupAnime,
  getCurrentAnimeSeason,
  getSeasonalAnimePage,
  getTopAllTimeAnime,
  getTrendingAnime,
  searchAniList,
} from "@/lib/anilist";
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
import {
  GENRE_WORDS,
  genreForScope,
  listHeading,
  NEWEST_SORT,
  SENTENCE_SORTS,
  sentenceParts,
  type DiscoverScope,
  type SentenceSlot,
} from "@/lib/discover-sentence";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types/media";

interface View extends DiscoverFilters {
  scope: DiscoverScope;
  query: string;
}

const REEL_SIZE = 20;
const SCOPES: DiscoverScope[] = ["movie", "tv", "anime"];
const DEFAULT_VIEW: View = {
  scope: "movie",
  query: "",
  ...DEFAULT_FILTERS,
};

/** Kunci isi rak: berubah hanya bila pilihan atau pencariannya berubah. */
function viewKey(view: View): string {
  return JSON.stringify({ ...view, query: view.query.trim() });
}
const DEFAULT_KEY = viewKey(DEFAULT_VIEW);

async function fetchAnime(sort: string): Promise<MediaItem[]> {
  if (sort === "vote_average.desc") return getTopAllTimeAnime(48);
  if (sort === NEWEST_SORT) {
    const { season, year } = getCurrentAnimeSeason();
    const { items } = await getSeasonalAnimePage({
      season,
      seasonYear: year,
      perPage: 48,
    });
    return items;
  }
  const trending = await getTrendingAnime(48).catch(() => []);
  return trending.length > 0 ? trending : getBackupAnime();
}

async function fetchPage(
  view: View,
  page: number,
  signal: AbortSignal
): Promise<MediaItem[]> {
  if (view.scope === "anime") return fetchAnime(view.sort);
  return fetchDiscoverPage(view.scope, view, page, signal);
}

function readUrl(): View {
  const sp = new URLSearchParams(window.location.search);
  const type = sp.get("type") as DiscoverScope;
  const scope = SCOPES.includes(type) ? type : "movie";
  const filters = readFilters(sp);
  return {
    ...filters,
    scope,
    query: sp.get("q") ?? "",
    genre: genreForScope(filters.genre, scope),
  };
}

function writeUrl(view: View) {
  const params = new URLSearchParams();
  if (view.query.trim()) params.set("q", view.query.trim());
  if (view.scope !== "movie") params.set("type", view.scope);
  for (const key of FILTER_KEYS) {
    if (view.scope === "anime" && key !== "sort") continue;
    if (view[key] !== DEFAULT_VIEW[key]) params.set(key, view[key]);
  }
  const qs = params.toString();
  window.history.replaceState(
    null,
    "",
    qs ? `${window.location.pathname}?${qs}` : window.location.pathname
  );
}

export function DiscoverStage({ movies }: { movies: MediaItem[] }) {
  const { locale, t } = useI18n();
  const c = t.catalog;
  const [view, setView] = React.useState(DEFAULT_VIEW);
  const [items, setItems] = React.useState(movies);
  const [shownKey, setShownKey] = React.useState(DEFAULT_KEY);
  const [page, setPage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(movies.length > 0);
  const [loading, setLoading] = React.useState(false);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);
  const [hubsOpen, setHubsOpen] = React.useState(false);
  const [centerIndex, setCenterIndex] = React.useState(REEL_START);
  const [preview, setPreview] = React.useState<MediaItem | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const requestRef = React.useRef<AbortController | null>(null);
  const listRef = React.useRef<HTMLElement>(null);

  const query = view.query.trim();
  const reelItems = React.useMemo(() => items.slice(0, REEL_SIZE), [items]);
  const center = reelItems[Math.min(centerIndex, reelItems.length - 1)];

  React.useEffect(() => setView(readUrl()), []);

  React.useEffect(() => {
    requestRef.current?.abort();
    const controller = new AbortController();
    const { signal } = controller;
    requestRef.current = controller;
    const key = viewKey(view);
    setPage(1);
    setLoadingMore(false);
    setFailed(false);

    const show = (next: MediaItem[], more: boolean) => {
      if (signal.aborted) return;
      setItems(uniqueByKey(next));
      setShownKey(key);
      setCenterIndex(REEL_START);
      setHasMore(more && next.length > 0);
    };

    if (key === DEFAULT_KEY && movies.length > 0) {
      show(movies, true);
      setLoading(false);
      return;
    }

    const search = async () => {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(query)}&type=all`,
        { signal }
      );
      if (!res.ok) throw new Error("search failed");
      const data = (await res.json()) as Record<
        "movies" | "tv" | "anime",
        MediaItem[] | undefined
      >;
      const found = [...(data.movies ?? []), ...(data.tv ?? [])];
      const anime = data.anime?.length
        ? data.anime
        : await searchAniList(query, 1, 24).catch(() => []);
      show([...found, ...anime], false);
    };

    setLoading(true);
    const timer = window.setTimeout(
      async () => {
        try {
          if (query) await search();
          else {
            const first = await fetchPage(view, 1, signal);
            // Anime dan katalog tanpa saringan pasti ada isinya; kosong berarti sumbernya gagal.
            const mustHaveTitles =
              view.scope === "anime" ||
              FILTER_KEYS.every((k) => view[k] === DEFAULT_VIEW[k]);
            if (first.length === 0 && mustHaveTitles) {
              throw new Error("empty catalog");
            }
            show(first, view.scope !== "anime");
          }
        } catch {
          if (signal.aborted) return;
          setItems([]);
          setHasMore(false);
          setFailed(true);
        } finally {
          if (!signal.aborted) setLoading(false);
        }
      },
      query ? 350 : 0
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [view, query, movies, attempt]);

  const loadMore = async () => {
    const signal = requestRef.current?.signal;
    if (!signal || signal.aborted || loading || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const next = await fetchPage(view, page + 1, signal);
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

  const update = (patch: Partial<View>) => {
    const next = { ...view, ...patch };
    next.genre = genreForScope(next.genre, next.scope);
    setView(next);
    writeUrl(next);
  };

  const openPreview = (item: MediaItem) => {
    setPreview(item);
    setPreviewOpen(true);
  };

  const scopeWords = { movie: c.wordMovie, tv: c.wordTv, anime: "anime" };
  const countryWords = COUNTRY_OPTIONS.map(
    ({ code, idLabel, enLabel }) =>
      [code, locale === "id" ? idLabel : enLabel] as const
  );
  const genreWords =
    view.scope === "anime"
      ? []
      : Object.entries(GENRE_WORDS[view.scope])
          .map(([id, words]) => [id, words[locale]] as const)
          .sort((a, b) => a[1].localeCompare(b[1], locale));
  const sortWords = [
    c.wordPopular,
    c.wordTopRated,
    view.scope === "anime" ? c.wordThisSeason : c.wordNewest,
  ];
  const slots: Record<
    SentenceSlot,
    { label: string; value: string; options: (readonly [string, string])[] }
  > = {
    type: {
      label: c.slotType,
      value: view.scope,
      options: SCOPES.map((scope) => [scope, scopeWords[scope]] as const),
    },
    genre: {
      label: c.slotGenre,
      value: view.genre,
      options: [["all", c.wordAnyGenre], ...genreWords],
    },
    country: {
      label: c.slotCountry,
      value: view.country,
      options: [["all", c.wordAnyCountry], ...countryWords],
    },
    sort: {
      label: c.slotSort,
      value: view.sort,
      options: SENTENCE_SORTS.map((sort, i) => [sort, sortWords[i]] as const),
    },
  };
  const chosen = (slot: "genre" | "country") =>
    view.scope === "anime" || view[slot] === "all"
      ? undefined
      : slots[slot].options.find(([value]) => value === view[slot])?.[1];

  const thisSeason = view.scope === "anime" && view.sort === NEWEST_SORT;
  const heading = query
    ? c.resultsFor.replace("{query}", query)
    : listHeading(locale, {
        type: thisSeason ? c.animeThisSeason : scopeWords[view.scope],
        genre: chosen("genre"),
        country: chosen("country"),
      });
  const centerMeta = center && [
    [
      center.mediaType === "movie"
        ? t.home.movieLabel
        : center.mediaType === "tv"
          ? c.tvTab
          : "Anime",
      center.year,
    ]
      .filter(Boolean)
      .join(" "),
    center.rating > 0 ? `rating ${center.rating}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div>
      <section className="discover-stage" aria-busy={loading}>
        {center && (
          <StageBackdrop
            src={center.backdropUrl || center.posterUrl}
            dimmed={loading}
          />
        )}

        <h1 className="discover-sentence">
          {query ? (
            <>
              {heading}.{" "}
              <button
                type="button"
                onClick={() => update({ query: "" })}
                className="sentence-word"
              >
                {c.clearSearch}
              </button>
            </>
          ) : (
            sentenceParts(locale, view.scope).map(({ text, slot }) =>
              slot ? (
                <WordSelect
                  key={slot}
                  {...slots[slot]}
                  onChange={(value) =>
                    update({ [slot === "type" ? "scope" : slot]: value })
                  }
                />
              ) : (
                text
              )
            )
          )}
        </h1>

        {center ? (
          <>
            <PosterReel
              key={shownKey}
              items={reelItems}
              label={c.reelLabel}
              onCenter={setCenterIndex}
              onOpen={openPreview}
            />
            <div
              aria-live="polite"
              className="relative z-10 px-5 text-center"
            >
              <div key={center.key} className="rise-in">
                <h2 className="line-clamp-1 font-display text-[clamp(25px,2.9vw,42px)] font-bold leading-tight tracking-tight text-[#FAFAFA]">
                  {center.title}
                </h2>
                <p className="mb-3 mt-1 text-[15px] text-[#D4D4D8] tabular-nums">
                  {centerMeta}
                </p>
                <div className="flex justify-center gap-2">
                  <Button asChild>
                    <Link href={getWatchHref(center)}>
                      <Play className="h-4 w-4 fill-current" />
                      {t.home.play}
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => openPreview(center)}
                  >
                    <Info className="h-4 w-4" strokeWidth={1.75} />
                    Info
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      listRef.current?.scrollIntoView({
                        behavior: window.matchMedia(
                          "(prefers-reduced-motion: reduce)"
                        ).matches
                          ? "auto"
                          : "smooth",
                      })
                    }
                  >
                    {c.seeAll}
                  </Button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div
            role="status"
            className="relative flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center text-[#D4D4D8]"
          >
            <p>{loading ? t.anime.loading : failed ? c.wallFailed : c.wallEmpty}</p>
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
      </section>

      <section ref={listRef} className="scroll-mt-20 px-4 pb-28 pt-3 sm:px-8">
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#FAFAFA] sm:text-[28px]">
          {heading}
        </h2>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="flex h-11 w-full items-center gap-2.5 rounded-2xl bg-[#1E1E24] px-3.5 focus-within:outline-2 focus-within:outline-[#F7F4EF] sm:w-72">
            <Search
              className="h-4 w-4 shrink-0 text-[#A1A1AA]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type="search"
              value={view.query}
              onChange={(e) => update({ query: e.target.value })}
              placeholder={c.searchPlaceholder}
              aria-label={c.searchPlaceholder}
              className="h-full w-full min-w-0 bg-transparent text-base text-[#FAFAFA] outline-none placeholder:text-[#A1A1AA] sm:text-sm"
            />
          </label>
          {!query && view.scope !== "anime" && (
            <>
              <div className="w-[calc(50%-4px)] sm:w-40">
                <Select
                  value={view.year}
                  onValueChange={(year) => update({ year })}
                >
                  <SelectTrigger aria-label={c.slotYear}>
                    <SelectValue placeholder={c.allYears} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{c.allYears}</SelectItem>
                    {getYearOptions().map((year) => (
                      <SelectItem key={year} value={year}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-[calc(50%-4px)] sm:w-40">
                <Select
                  value={view.rating}
                  onValueChange={(rating) => update({ rating })}
                >
                  <SelectTrigger aria-label={c.slotRating}>
                    <SelectValue placeholder={c.anyRating} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">{c.anyRating}</SelectItem>
                    <SelectItem value="6">{c.rating6}</SelectItem>
                    <SelectItem value="7">{c.rating7}</SelectItem>
                    <SelectItem value="8">{c.rating8}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
          <div className="-mx-3 flex flex-wrap sm:mx-0 sm:ml-auto">
            <Button
              type="button"
              variant="ghost"
              aria-expanded={hubsOpen}
              onClick={() => setHubsOpen(!hubsOpen)}
              className="px-3"
            >
              {t.home.studiosNetworks}
            </Button>
            <Button asChild variant="ghost" className="px-3">
              <Link href="/upcoming">
                <CalendarDays className="h-4 w-4" strokeWidth={1.75} />
                {c.releaseCalendar}
              </Link>
            </Button>
          </div>
        </div>

        {hubsOpen && (
          <div className="rise-in mt-4">
            <NetworkHubsStrip compact />
          </div>
        )}

        <ul
          key={shownKey}
          className={cn(
            "mt-5 grid grid-cols-2 gap-x-2.5 gap-y-4 transition-[filter] sm:gap-x-3 sm:gap-y-6 md:grid-cols-3 lg:grid-cols-4",
            loading && "brightness-50"
          )}
        >
          {items.map((item, index) => {
            const still = item.backdropUrl || item.posterUrl;
            return (
              <li
                key={item.key}
                className="deal-in min-w-0"
                style={{ "--i": index % 20 } as React.CSSProperties}
              >
                <button
                  type="button"
                  onClick={() => openPreview(item)}
                  className="group block w-full cursor-pointer rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F7F4EF]"
                >
                  <span className="block aspect-video overflow-hidden rounded-xl bg-[#1E1E24] transition-[scale] duration-300 ease-(--ease-land) group-hover:scale-[1.025]">
                    {still && (
                      <img
                        src={still.replace("/t/p/w1280/", "/t/p/w780/")}
                        alt=""
                        width={780}
                        height={439}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </span>
                  <span className="mt-2 block truncate text-[13px] font-semibold text-[#FAFAFA] sm:text-[15px]">
                    {item.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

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

/** Gambar baru terbuka dari tengah, menutupi gambar sebelumnya. */
function StageBackdrop({ src, dimmed }: { src: string | null; dimmed: boolean }) {
  const [layers, setLayers] = React.useState([{ id: 0, src }]);

  React.useEffect(() => {
    setLayers((prev) => {
      const top = prev[prev.length - 1];
      return top.src === src ? prev : [top, { id: top.id + 1, src }];
    });
  }, [src]);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "discover-backdrop transition-[filter] duration-300",
        dimmed && "brightness-50"
      )}
    >
      {layers.map(
        (layer) =>
          layer.src && (
            <img
              key={layer.id}
              src={layer.src}
              alt=""
              width={1280}
              height={720}
              fetchPriority={layer.id === 0 ? "high" : undefined}
              className={layer.id > 0 ? "stage-open" : undefined}
            />
          )
      )}
    </div>
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Clapperboard,
  Compass,
  Film,
  Loader2,
  Shuffle,
  Star,
  Tv,
} from "lucide-react";
import { toast } from "sonner";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { OPEN_COMMAND_EVENT } from "@/components/layout/Navbar";
import { useI18n } from "@/components/layout/LanguageProvider";
import { searchAniList } from "@/lib/anilist";
import { fetchRandomPick } from "@/lib/random-pick";
import type { MediaItem } from "@/types/media";

interface SearchResponse {
  movies: MediaItem[];
  tv: MediaItem[];
  anime: MediaItem[];
}

export function getWatchHref(item: MediaItem): string {
  if (item.mediaType === "movie") return `/watch/movie/${item.id}`;
  if (item.mediaType === "tv") return `/watch/tv/${item.id}/1/1`;
  return `/watch/anime/${item.id}/1`;
}

export function CommandSearch({
  initialOpen = false,
}: {
  initialOpen?: boolean;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const [open, setOpen] = React.useState(initialOpen);
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [results, setResults] = React.useState<SearchResponse>({
    movies: [],
    tv: [],
    anime: [],
  });

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    const onOpenEvent = () => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_COMMAND_EVENT, onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_COMMAND_EVENT, onOpenEvent);
    };
  }, []);

  React.useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ movies: [], tv: [], anime: [] });
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&type=all`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          setResults({ movies: [], tv: [], anime: [] });
          return;
        }
        const data = (await res.json()) as SearchResponse;
        const movies = data.movies || [];
        const tv = data.tv || [];
        const anime = data.anime || [];
        if (controller.signal.aborted) return;
        setResults({ movies, tv, anime });
        if (anime.length > 0) return;

        // Film dan TV tampil dulu; AniList bisa lambat atau membatasi permintaan.
        if (movies.length + tv.length > 0) setLoading(false);
        const found = await searchAniList(trimmed, 1, 8);
        if (!controller.signal.aborted) setResults({ movies, tv, anime: found });
      } catch {
        // Ignore abort errors
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const navigateTo = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const handleSurpriseMe = async () => {
    try {
      const data = await fetchRandomPick();
      if (data.item) {
        toast.success(`${t.search.pickedToastPrefix} "${data.item.title}"`);
      }
      navigateTo(data.watchHref || "/watch/movie/438631");
    } catch {
      toast.error(t.search.randomError);
    }
  };

  const hasQuery = query.trim().length > 0;
  const totalCount =
    results.movies.length + results.tv.length + results.anime.length;

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput
        placeholder={t.search.placeholder}
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        {loading && (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#A1A1AA]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{t.search.searching}</span>
          </div>
        )}

        {!loading && hasQuery && totalCount === 0 && (
          <CommandEmpty>
            {t.search.noResultsPrefix} &ldquo;{query}&rdquo;.
          </CommandEmpty>
        )}

        {!hasQuery && (
          <CommandGroup heading={t.search.quickActions}>
            <CommandItem onSelect={() => void handleSurpriseMe()}>
              <Shuffle className="h-4 w-4 text-[#FACC15]" strokeWidth={1.75} />
              <span>{t.search.surpriseMe}</span>
            </CommandItem>
            <CommandItem onSelect={() => navigateTo("/movies")}>
              <Clapperboard className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
              <span>{t.search.browseMovies}</span>
            </CommandItem>
            <CommandItem onSelect={() => navigateTo("/tv")}>
              <Tv className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
              <span>{t.search.browseTv}</span>
            </CommandItem>
            <CommandItem onSelect={() => navigateTo("/anime")}>
              <Compass className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
              <span>{t.search.exploreAnime}</span>
            </CommandItem>
            <CommandItem onSelect={() => navigateTo("/my-list")}>
              <Bookmark className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
              <span>{t.search.openMyList}</span>
            </CommandItem>
          </CommandGroup>
        )}

        {!loading && results.movies.length > 0 && (
          <CommandGroup heading={t.search.moviesGroup}>
            {results.movies.slice(0, 6).map((item) => (
              <SearchResultRow
                key={item.key}
                item={item}
                onSelect={() => navigateTo(getWatchHref(item))}
              />
            ))}
          </CommandGroup>
        )}

        {!loading && results.tv.length > 0 && (
          <CommandGroup heading={t.search.tvGroup}>
            {results.tv.slice(0, 6).map((item) => (
              <SearchResultRow
                key={item.key}
                item={item}
                onSelect={() => navigateTo(getWatchHref(item))}
              />
            ))}
          </CommandGroup>
        )}

        {!loading && results.anime.length > 0 && (
          <CommandGroup heading={t.search.animeGroup}>
            {results.anime.slice(0, 6).map((item) => (
              <SearchResultRow
                key={item.key}
                item={item}
                onSelect={() => navigateTo(getWatchHref(item))}
              />
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}

function SearchResultRow({
  item,
  onSelect,
}: {
  item: MediaItem;
  onSelect: () => void;
}) {
  return (
    <CommandItem value={`${item.key} ${item.title}`} onSelect={onSelect}>
      <div className="h-12 w-8 shrink-0 overflow-hidden rounded-md bg-[#1E1E24]">
        {item.posterUrl ? (
          <img
            src={item.posterUrl}
            alt={item.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Film className="h-4 w-4 text-[#A1A1AA]" strokeWidth={1.75} />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-[#FAFAFA]">{item.title}</p>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-[#A1A1AA] tabular-nums">
          <span>{item.year || "TBA"}</span>
          {item.rating > 0 && (
            <span className="inline-flex items-center gap-1 text-[#FACC15]">
              <Star className="h-3 w-3 fill-[#FACC15]" />
              {item.rating}
            </span>
          )}
        </div>
      </div>
      <Badge variant="muted" className="uppercase text-[10px]">
        {item.mediaType}
      </Badge>
    </CommandItem>
  );
}

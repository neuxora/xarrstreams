import * as React from "react";
import Link from "@/components/ui/link";
import { useRouter } from "@/lib/navigation";
import {
  ArrowDownUp,
  Check,
  Download,
  LayoutGrid,
  List,
  Search,
} from "lucide-react";
import { useI18n } from "@/components/layout/LanguageProvider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getProgressForKey,
  getWatchedEpisodes,
  markEpisodesUpTo,
  STORAGE_SYNC_EVENT,
  toggleEpisodeWatched,
} from "@/lib/storage";
import { cn } from "@/lib/utils";
import type { TvEpisode, TvSeasonSummary } from "@/types/media";

interface TvEpisodeSelectorProps {
  mode: "tv";
  tvId: number;
  seasons: TvSeasonSummary[];
  currentSeason: number;
  currentEpisode: number;
  episodes: TvEpisode[];
  onDownloadEpisode?: (season: number, episode: number) => void;
}

interface AnimeEpisodeSelectorProps {
  mode: "anime";
  animeId: number;
  totalEpisodes: number;
  currentEpisode: number;
}

type EpisodeSelectorProps = TvEpisodeSelectorProps | AnimeEpisodeSelectorProps;

export function EpisodeSelector(props: EpisodeSelectorProps) {
  const router = useRouter();
  const { locale } = useI18n();
  const [watchedEps, setWatchedEps] = React.useState<number[]>([]);
  const [currentProgressPct, setCurrentProgressPct] = React.useState(0);
  const [jumpValue, setJumpValue] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [reversed, setReversed] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<"card" | "list">("card");
  const blockSize = 50;
  const [activeBlock, setActiveBlock] = React.useState(
    String(Math.floor((props.currentEpisode - 1) / blockSize))
  );

  const mediaKey =
    props.mode === "tv"
      ? `tv:${props.tvId}:s${props.currentSeason}`
      : `anime:${props.animeId}`;

  const progressLookupKey =
    props.mode === "tv" ? `tv:${props.tvId}` : `anime:${props.animeId}`;
  const currentSeasonNumber = props.mode === "tv" ? props.currentSeason : 0;

  React.useEffect(() => {
    const sync = () => {
      const map = getWatchedEpisodes();
      setWatchedEps(map[mediaKey] || []);
      const prog = getProgressForKey(progressLookupKey);
      if (
        prog &&
        prog.duration > 0 &&
        prog.episode === props.currentEpisode &&
        (props.mode !== "tv" || prog.season === currentSeasonNumber)
      ) {
        setCurrentProgressPct(
          Math.min(100, Math.max(0, Math.round((prog.currentTime / prog.duration) * 100)))
        );
      } else {
        setCurrentProgressPct(0);
      }
    };
    sync();
    window.addEventListener(STORAGE_SYNC_EVENT, sync);
    return () => window.removeEventListener(STORAGE_SYNC_EVENT, sync);
  }, [mediaKey, progressLookupKey, props.currentEpisode, props.mode, currentSeasonNumber]);

  const handleToggleWatched = (epNum: number) => {
    toggleEpisodeWatched(mediaKey, epNum);
  };

  const handleMarkUpToCurrent = () => {
    markEpisodesUpTo(mediaKey, props.currentEpisode);
  };

  React.useEffect(() => {
    setActiveBlock(String(Math.floor((props.currentEpisode - 1) / blockSize)));
  }, [props.currentEpisode]);

  // Episode yang sedang diputar langsung terlihat di daftar panjang.
  const listRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>("[aria-current]");
    if (list && current) list.scrollTop = current.offsetTop - 12;
  }, [props.currentEpisode, activeBlock]);

  const isId = locale === "id";
  const orderButton = (
    <button
      type="button"
      className="act"
      aria-pressed={reversed}
      onClick={() => setReversed((prev) => !prev)}
    >
      <ArrowDownUp strokeWidth={1.75} aria-hidden="true" />
      {reversed ? (isId ? "Terbaru" : "Newest") : isId ? "Urut" : "Oldest"}
    </button>
  );
  const markUpTo = props.currentEpisode > 1 && (
    <button type="button" className="lnk" onClick={handleMarkUpToCurrent}>
      {isId
        ? `Tandai ep 1–${props.currentEpisode} ditonton`
        : `Mark Ep 1–${props.currentEpisode} Watched`}
    </button>
  );

  if (props.mode === "tv") {
    const seasons =
      props.seasons.length > 0
        ? props.seasons
        : [
            {
              id: 1,
              name: `${isId ? "Musim" : "Season"} ${props.currentSeason}`,
              seasonNumber: props.currentSeason,
              episodeCount: Math.max(props.episodes.length, props.currentEpisode, 10),
              posterUrl: null,
              airDate: "",
            },
          ];

    const allEpisodes: TvEpisode[] =
      props.episodes.length > 0
        ? props.episodes
        : Array.from({
            length:
              seasons.find((s) => s.seasonNumber === props.currentSeason)
                ?.episodeCount || 10,
          }).map((_, i) => ({
            id: i + 1,
            episodeNumber: i + 1,
            seasonNumber: props.currentSeason,
            name: `Episode ${i + 1}`,
            overview: "",
            stillUrl: null,
            runtime: null,
            airDate: "",
          }));

    const watchedInSeason = allEpisodes.filter((ep) =>
      watchedEps.includes(ep.episodeNumber)
    ).length;

    const q = searchQuery.trim().toLowerCase();
    const visibleEpisodes = allEpisodes
      .filter(
        (ep) =>
          !q ||
          String(ep.episodeNumber).includes(q) ||
          ep.name.toLowerCase().includes(q)
      )
      .sort((a, b) =>
        reversed
          ? b.episodeNumber - a.episodeNumber
          : a.episodeNumber - b.episodeNumber
      );

    return (
      <>
        <div className="eh">
          <h2 className="head">{isId ? "Episode" : "Episodes"}</h2>
          <Select
            value={String(props.currentSeason)}
            onValueChange={(val) => router.push(`/watch/tv/${props.tvId}/${val}/1`)}
          >
            <SelectTrigger
              className="pick"
              aria-label={isId ? "Pilih musim" : "Choose season"}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {seasons.map((season) => (
                <SelectItem
                  key={season.seasonNumber}
                  value={String(season.seasonNumber)}
                >
                  {season.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <label className="find">
            <Search aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isId ? "Cari" : "Search"}
              aria-label={isId ? "Cari episode" : "Search episodes"}
            />
          </label>
          {orderButton}
          <button
            type="button"
            className="act view"
            aria-label={isId ? "Tampilan kartu" : "Card view"}
            aria-pressed={viewMode === "card"}
            onClick={() => setViewMode("card")}
          >
            <LayoutGrid strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="act view"
            aria-label={isId ? "Tampilan daftar" : "List view"}
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
          >
            <List strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <p className="tally num">
          <span>
            {watchedInSeason}/{allEpisodes.length} {isId ? "ditonton" : "watched"}
          </span>
          {markUpTo}
        </p>

        <div ref={listRef} className="elist">
          {visibleEpisodes.length === 0 ? (
            <p>
              {isId
                ? "Tidak ada episode yang cocok. Coba kata atau nomor lain."
                : "No episodes match. Try another word or number."}
            </p>
          ) : (
            <ol className={cn("eps", viewMode === "card" && "cards")}>
              {visibleEpisodes.map((ep) => {
                const isCurrent = ep.episodeNumber === props.currentEpisode;
                const isWatched = watchedEps.includes(ep.episodeNumber);
                const downloadLabel = `${isId ? "Unduh" : "Download"} episode ${ep.episodeNumber}`;
                const watchedLabel = isId
                  ? `Tandai episode ${ep.episodeNumber} ${isWatched ? "belum ditonton" : "sudah ditonton"}`
                  : `Mark episode ${ep.episodeNumber} ${isWatched ? "unwatched" : "watched"}`;
                return (
                  <li
                    key={ep.episodeNumber}
                    className={cn("ep", isWatched && !isCurrent && "done")}
                    aria-current={isCurrent || undefined}
                  >
                    <Link
                      href={`/watch/tv/${props.tvId}/${props.currentSeason}/${ep.episodeNumber}`}
                      className="pic"
                    >
                      <span>
                        {ep.stillUrl && (
                          <img src={ep.stillUrl} alt="" loading="lazy" />
                        )}
                        {isCurrent && currentProgressPct > 0 && (
                          <i
                            style={
                              { "--p": `${currentProgressPct}%` } as React.CSSProperties
                            }
                          />
                        )}
                      </span>
                      <div className="min-w-0">
                        <b>
                          {ep.episodeNumber}. {ep.name}
                        </b>
                        <small className="num">
                          {ep.runtime
                            ? `${ep.runtime} ${isId ? "menit" : "min"}`
                            : ep.airDate}
                        </small>
                        {ep.overview && <p className="ov">{ep.overview}</p>}
                      </div>
                    </Link>
                    <div className="tools">
                      {props.onDownloadEpisode && (
                        <button
                          type="button"
                          onClick={() =>
                            props.onDownloadEpisode?.(
                              props.currentSeason,
                              ep.episodeNumber
                            )
                          }
                          aria-label={downloadLabel}
                          title={downloadLabel}
                        >
                          <Download strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleWatched(ep.episodeNumber)}
                        aria-pressed={isWatched}
                        aria-label={watchedLabel}
                        title={watchedLabel}
                      >
                        <Check strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </>
    );
  }

  const total = Math.max(1, props.totalEpisodes);
  const blockCount = Math.ceil(total / blockSize);
  const watchedAnimeCount = watchedEps.filter((n) => n >= 1 && n <= total).length;
  const isCurrentAnimeWatched = watchedEps.includes(props.currentEpisode);
  const blockRange = (idx: number) =>
    [idx * blockSize + 1, Math.min(total, (idx + 1) * blockSize)] as const;
  const [start, end] = blockRange(Number(activeBlock));
  const eps = Array.from(
    { length: Math.max(0, end - start + 1) },
    (_, offset) => start + offset
  );
  if (reversed) eps.reverse();

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(jumpValue);
    if (!Number.isFinite(num) || num < 1) return;
    const clamped = Math.min(total, Math.floor(num));
    router.push(`/watch/anime/${props.animeId}/${clamped}`);
    setJumpValue("");
  };

  return (
    <>
      <div className="eh">
        <h2 className="head">{isId ? "Episode" : "Episodes"}</h2>
        {blockCount > 1 && (
          <Select value={activeBlock} onValueChange={setActiveBlock}>
            <SelectTrigger
              className="pick num"
              aria-label={isId ? "Pilih rentang episode" : "Choose episode range"}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: blockCount }, (_, idx) => (
                <SelectItem key={idx} value={String(idx)}>
                  {blockRange(idx).join("–")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <form onSubmit={handleJump} className="find">
          <input
            type="number"
            min={1}
            max={total}
            value={jumpValue}
            onChange={(e) => setJumpValue(e.target.value)}
            placeholder={isId ? "Nomor" : "Number"}
            aria-label={isId ? "Lompat ke nomor episode" : "Jump to episode number"}
          />
          <button type="submit" className="lnk">
            {isId ? "Buka" : "Go"}
          </button>
        </form>
        {orderButton}
      </div>

      <p className="tally num">
        <span>
          {watchedAnimeCount}/{total} {isId ? "ditonton" : "watched"}
        </span>
        <button
          type="button"
          className="lnk"
          aria-pressed={isCurrentAnimeWatched}
          onClick={() => handleToggleWatched(props.currentEpisode)}
        >
          {isCurrentAnimeWatched
            ? isId
              ? `Ep ${props.currentEpisode} sudah ditonton`
              : `Ep ${props.currentEpisode} Watched`
            : isId
              ? `Tandai ep ${props.currentEpisode} ditonton`
              : `Mark Ep ${props.currentEpisode} Watched`}
        </button>
        {markUpTo}
      </p>

      <div ref={listRef} className="elist">
        <div className="nums num">
          {eps.map((epNum) => {
            const isWatched = watchedEps.includes(epNum);
            return (
              <Link
                key={epNum}
                href={`/watch/anime/${props.animeId}/${epNum}`}
                aria-current={epNum === props.currentEpisode || undefined}
                aria-label={`Episode ${epNum}${isWatched ? (isId ? ", sudah ditonton" : ", watched") : ""}`}
                className={cn(isWatched && "done")}
              >
                {epNum}
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}

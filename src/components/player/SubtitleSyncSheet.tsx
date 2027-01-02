import * as React from "react";
import { createPortal } from "react-dom";
import { Check, Upload } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/layout/LanguageProvider";
import { SubtitleScript, SubtitleSizePicker } from "@/components/player/SubtitleScript";
import { Dialog, DialogFull, DialogTitle } from "@/components/ui/dialog";
import { getAnimeDetail } from "@/lib/anilist";
import {
  deleteSavedSubtitle,
  readSavedSubtitle,
  saveSubtitle,
  type SavedSubtitle,
  type SourceSubtitle,
} from "@/lib/subtitle-store";
import {
  countTranslationParts,
  fetchAnimeTracks,
  fetchOpenSubtitlesTracks,
  getSubtitleSizeClass,
  lastStartedCue,
  MAX_SUBTITLE_FILE_BYTES,
  parseSubtitleText,
  pickByTiming,
  rankSubtitleTracks,
  SUBTITLE_LANGUAGES,
  translateCues,
  type SubtitleCue,
  type SubtitleSize,
  type SubtitleTrack,
} from "@/lib/subtitles";
import type { MediaType } from "@/types/media";

/** `script`: naskah di samping video. `pick`: layar penuh pilihan bahasa. */
export type SubtitleView = "script" | "pick" | null;

export interface SubtitleStatus {
  loaded: boolean;
  active: boolean;
  offsetSec: number;
}

interface SubtitleSyncSheetProps {
  view: SubtitleView;
  onViewChange: (view: SubtitleView) => void;
  slot: HTMLElement | null;
  mediaType: MediaType;
  id: number;
  title: string;
  season?: number;
  episode?: number;
  activeLabel: string | null;
  cues: SubtitleCue[];
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  offsetSec: number;
  onOffsetChange: (nextOffset: number) => void;
  size: SubtitleSize;
  onSizeChange: (size: SubtitleSize) => void;
  lang: string;
  onLangChange: (lang: string) => void;
  onLoadCues: (cues: SubtitleCue[], label: string) => void;
  onClearCues: () => void;
  currentTimeSec: number;
  playing: boolean;
  reportGapSec: number;
  backdropUrl?: string | null;
}

const TRANSLATE_ERRORS: Record<string, { id: string; en: string }> = {
  "daily-limit": {
    id: "Kuota terjemahan hari ini habis. Coba lagi besok.",
    en: "Today's translation quota is used up. Try again tomorrow.",
  },
  rate: {
    id: "Terlalu banyak permintaan. Tunggu satu menit, lalu lanjutkan.",
    en: "Too many requests. Wait a minute, then continue.",
  },
  "not-configured": {
    id: "Terjemahan AI belum diaktifkan di situs ini.",
    en: "AI translation is not enabled on this site yet.",
  },
};

async function downloadCues(track: SubtitleTrack): Promise<SubtitleCue[]> {
  const res = await fetch(`/api/subtitles/fetch?url=${encodeURIComponent(track.url)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseSubtitleText(await res.text());
}

const sourceName = (track: SubtitleTrack) =>
  track.source === "wyzie" ? "Wyzie Subs" : "OpenSubtitles";

const trackLabel = (track: SubtitleTrack, index: number) =>
  `${track.langLabel} #${index + 1} (${sourceName(track)})`;

export function SubtitleSyncSheet({
  view,
  onViewChange,
  slot,
  mediaType,
  id,
  title,
  season = 1,
  episode = 1,
  activeLabel,
  cues,
  enabled,
  onEnabledChange,
  offsetSec,
  onOffsetChange,
  size,
  onSizeChange,
  lang,
  onLangChange,
  onLoadCues,
  onClearCues,
  currentTimeSec,
  playing,
  reportGapSec,
  backdropUrl,
}: SubtitleSyncSheetProps) {
  const { locale } = useI18n();
  const isId = locale === "id";
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const openerRef = React.useRef<HTMLElement | null>(null);
  const [tracks, setTracks] = React.useState<SubtitleTrack[]>([]);
  const [isSearching, setIsSearching] = React.useState(false);
  const [searchedFor, setSearchedFor] = React.useState<string | null>(null);
  const [searchFailed, setSearchFailed] = React.useState(false);
  const [loadingTrackId, setLoadingTrackId] = React.useState<string | null>(null);
  const [source, setSource] = React.useState<SourceSubtitle | null>(null);
  const [percent, setPercent] = React.useState<number | null>(null);
  const translationRef = React.useRef<AbortController | null>(null);
  const savedRef = React.useRef<SavedSubtitle | null>(null);
  const storeKey = `${mediaType}:${id}:${season}:${episode}`;
  const latestRef = React.useRef({ isId, onLoadCues, storeKey, timeSec: 0 });
  latestRef.current = { isId, onLoadCues, storeKey, timeSec: currentTimeSec - offsetSec };

  const stopTranslation = React.useCallback(() => {
    translationRef.current?.abort();
    translationRef.current = null;
    setPercent(null);
  }, []);

  const keep = React.useCallback(
    (saved: SavedSubtitle) => {
      savedRef.current = saved;
      saveSubtitle(storeKey, saved);
    },
    [storeKey]
  );

  const runTranslation = React.useCallback(
    async (saved: SavedSubtitle, title: string) => {
      const { source: from, translation } = saved;
      const controller = new AbortController();
      translationRef.current = controller;
      const toPercent = (finished: number[]) =>
        Math.round((finished.length / countTranslationParts(from.cues)) * 100);
      const finished = translation?.finished ?? [];
      setPercent(toPercent(finished));
      // Setelah dimuat ulang posisi video belum diketahui, jadi mulai dari posisi semula.
      const getTimeSec = () =>
        latestRef.current.timeSec > 0
          ? latestRef.current.timeSec
          : (from.cues[finished[0] ?? 0]?.startTime ?? 0);
      // Disimpan sebelum bagian pertama selesai, supaya reload saat itu juga tetap dilanjutkan.
      if (!translation) keep({ ...saved, translation: { title, finished } });
      try {
        await translateCues({
          cues: from.cues,
          title,
          getTimeSec,
          signal: controller.signal,
          translated: translation ? saved.cues : undefined,
          finished,
          onPart: (cues, done) => {
            const word = latestRef.current.isId ? "dari" : "from";
            const label = `Indonesia (AI), ${word} ${from.label}`;
            latestRef.current.onLoadCues(cues, label);
            keep({ source: from, cues, label, translation: { title, finished: done } });
            setPercent(toPercent(done));
          },
        });
        toast.success(
          latestRef.current.isId
            ? "Sub Indonesia selesai dibuat."
            : "Indonesian subtitles are ready."
        );
      } catch (error) {
        if (controller.signal.aborted) return;
        const lang = latestRef.current.isId ? "id" : "en";
        const known = TRANSLATE_ERRORS[error instanceof Error ? error.message : ""];
        toast.error(
          known?.[lang] ??
            (lang === "id"
              ? "Terjemahan terhenti. Klik lagi untuk melanjutkan."
              : "Translation stopped. Click again to continue.")
        );
        setPercent(null);
      }
    },
    [keep]
  );

  React.useEffect(() => {
    setTracks([]);
    setSearchedFor(null);
    setSource(null);
    savedRef.current = null;
    let stale = false;
    void readSavedSubtitle(storeKey).then((saved) => {
      // Pilihan yang dibuat selagi simpanan dibaca lebih baru daripada simpanannya.
      if (stale || !saved || savedRef.current) return;
      savedRef.current = saved;
      setSource(saved.source);
      latestRef.current.onLoadCues(saved.cues, saved.label);
      if (!saved.translation) return;
      const { title, finished } = saved.translation;
      if (finished.length >= countTranslationParts(saved.source.cues)) setPercent(100);
      else void runTranslation(saved, title);
    });
    return () => {
      stale = true;
      stopTranslation();
    };
  }, [runTranslation, stopTranslation, storeKey]);

  const searchKey = `${storeKey}:${lang}`;
  const searchKeyRef = React.useRef(searchKey);
  searchKeyRef.current = searchKey;

  const handleSearch = React.useCallback(async () => {
    // Penonton bisa mengganti bahasa sebelum jawaban sebelumnya datang.
    const isStale = () => searchKeyRef.current !== searchKey;
    setTracks([]);
    setIsSearching(true);
    setSearchFailed(false);
    setSearchedFor(searchKey);
    try {
      const params = new URLSearchParams({
        mediaType,
        id: String(id),
        lang,
      });
      if (mediaType === "tv") params.set("season", String(season));
      if (mediaType !== "movie") params.set("episode", String(episode));
      const res = await fetch(`/api/subtitles/search?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as
        | { imdbId: null; tracks?: SubtitleTrack[] }
        | {
            imdbId: string;
            mediaType: "movie" | "tv";
            season: number;
            episode: number;
            episodeTitle?: string;
            title?: string;
            tracks?: SubtitleTrack[];
          };
      const found = Array.isArray(data.tracks) ? data.tracks : [];
      if (data.imdbId) {
        try {
          const detail =
            mediaType === "anime" ? await getAnimeDetail(id).catch(() => null) : null;
          found.push(
            ...(mediaType === "anime" && data.mediaType === "tv"
              ? await fetchAnimeTracks({
                  ...data,
                  // Tanpa titik dua: judul Inggris AniList menyelipkan nama seri ke nama arc-nya.
                  titles: [
                    data.title,
                    detail?.romajiTitle,
                    detail?.title.replaceAll(":", " "),
                  ].filter((name) => name != null),
                })
              : await fetchOpenSubtitlesTracks(
                  data.mediaType,
                  data.imdbId,
                  data.season,
                  data.episode
                ))
          );
        } catch (error) {
          if (found.length === 0) throw error;
        }
      }
      if (!isStale()) setTracks(rankSubtitleTracks(found, lang));
    } catch {
      if (!isStale()) setSearchFailed(true);
    } finally {
      if (!isStale()) setIsSearching(false);
    }
  }, [episode, id, lang, mediaType, searchKey, season]);

  // Bahasa langsung dicari begitu layar pilihan dibuka atau bahasanya diganti.
  React.useEffect(() => {
    if (view === "pick" && searchedFor !== searchKey) void handleSearch();
  }, [handleSearch, searchKey, searchedFor, view]);

  const handleSelectTrack = React.useCallback(
    async (
      track: SubtitleTrack,
      index: number,
      downloaded?: SubtitleCue[]
    ): Promise<SourceSubtitle | null> => {
      stopTranslation();
      setLoadingTrackId(track.id);
      try {
        const cues = downloaded ?? (await downloadCues(track));
        // Penonton sudah pindah episode selagi file diunduh.
        if (latestRef.current.storeKey !== storeKey) return null;
        if (cues.length === 0) {
          toast.error("File subtitle kosong atau format tidak didukung.");
          return null;
        }
        const label = trackLabel(track, index);
        onLoadCues(cues, label);
        onEnabledChange(true);
        toast.success(`Subtitle dimuat: ${label}`);
        const loaded = { cues, label, lang: track.lang };
        setSource(loaded);
        keep({ source: loaded, cues, label });
        onViewChange("script");
        return loaded;
      } catch {
        toast.error("Gagal mengunduh file subtitle.");
        return null;
      } finally {
        setLoadingTrackId(null);
      }
    },
    [keep, onEnabledChange, onLoadCues, onViewChange, stopTranslation, storeKey]
  );

  const handleFileChange = React.useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;

      if (file.size > MAX_SUBTITLE_FILE_BYTES) {
        toast.error("Ukuran file subtitle maksimal 5 MB.");
        return;
      }

      try {
        const text = await file.text();
        const cues = parseSubtitleText(text);
        if (cues.length === 0) {
          toast.error("File .srt/.vtt tidak valid atau tidak berisi dialog.");
          return;
        }
        stopTranslation();
        const loaded = { cues, label: file.name, lang: "" };
        setSource(loaded);
        keep({ source: loaded, cues, label: file.name });
        onLoadCues(cues, file.name);
        onEnabledChange(true);
        onViewChange("script");
        toast.success(`Subtitle lokal dimuat (${cues.length} baris).`);
      } catch {
        toast.error("Gagal membaca file subtitle.");
      }
    },
    [keep, onEnabledChange, onLoadCues, onViewChange, stopTranslation]
  );

  // Sub yang sudah berbahasa Indonesia tidak diterjemahkan, jadi AI memakai sub Inggris dari hasil pencarian.
  const translateFrom = source?.lang === "id" ? null : source;
  const english = tracks.filter((track) => track.lang === "en").slice(0, 8);
  const canTranslate = translateFrom !== null || english.length > 0;

  const handleTranslate = async () => {
    if (!translateFrom) {
      setLoadingTrackId(english[0].id);
      const files = await Promise.all(english.map((track) => downloadCues(track).catch(() => [])));
      const best = pickByTiming(files);
      if (!(await handleSelectTrack(english[best], tracks.indexOf(english[best]), files[best]))) return;
    }
    const saved = savedRef.current;
    onViewChange("script");
    if (saved) await runTranslation(saved, saved.translation?.title ?? title);
  };

  const languageName = React.useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "language" });
    return (code: string) => names.of(code) ?? code;
  }, [locale]);

  const translating = percent !== null && percent < 100;
  const isAi = percent !== null || activeLabel?.startsWith("Indonesia (AI)");
  const name = isAi
    ? "Indonesia (AI)"
    : source?.lang
      ? languageName(source.lang)
      : (activeLabel ?? (isId ? "Belum ada subtitle" : "No subtitles loaded"));
  const detail = translating
    ? `${isId ? "Menerjemahkan" : "Translating"} ${percent}%`
    : source?.lang || isAi
      ? (activeLabel ?? "")
      : isId
        ? "File sendiri"
        : "Your own file";

  const removeSubtitle = () => {
    stopTranslation();
    setSource(null);
    savedRef.current = null;
    deleteSavedSubtitle(storeKey);
    onClearCues();
    onViewChange(null);
  };

  const sample =
    cues[Math.max(0, lastStartedCue(cues, currentTimeSec - offsetSec))]?.text ??
    (isId ? "Contoh teks subtitle di layar" : "This is how subtitles look");
  // Tetap terpasang di balik layar pilihan, supaya fokus kembali ke tombol "Ganti".
  const showScript = view !== null && slot && cues.length > 0;

  return (
    <>
      {showScript &&
        createPortal(
          <SubtitleScript
            cues={cues}
            name={name}
            detail={detail}
            translating={translating}
            enabled={enabled}
            onEnabledChange={onEnabledChange}
            offsetSec={offsetSec}
            onOffsetChange={onOffsetChange}
            size={size}
            onSizeChange={onSizeChange}
            currentTimeSec={currentTimeSec}
            playing={playing}
            reportGapSec={reportGapSec}
            onPick={() => onViewChange("pick")}
            onRemove={removeSubtitle}
            onClose={() => onViewChange(null)}
          />,
          slot
        )}

      <Dialog
        open={view === "pick"}
        onOpenChange={(open) => {
          if (!open) onViewChange(cues.length > 0 ? "script" : null);
        }}
      >
        {/* Dibuka tanpa DialogTrigger, jadi Radix tidak tahu ke mana fokus harus kembali. */}
        <DialogFull
          onOpenAutoFocus={() => {
            openerRef.current = document.activeElement as HTMLElement | null;
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            openerRef.current?.focus();
          }}
        >
          <div className="pk">
            {backdropUrl && (
              <div className="pkb" aria-hidden="true">
                <img src={backdropUrl} alt="" />
              </div>
            )}
            <DialogTitle className="sr-only">
              {isId ? "Pilih subtitle" : "Choose subtitles"}
            </DialogTitle>

            <div
              className="bhs"
              role="group"
              aria-label={isId ? "Bahasa subtitle" : "Subtitle language"}
            >
              {SUBTITLE_LANGUAGES.map(({ code }) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={code === lang}
                  onClick={() => onLangChange(code)}
                >
                  {languageName(code)}
                </button>
              ))}
            </div>

            <div className="pkl">
              {canTranslate && percent !== 100 && (
                <div className="pka">
                  <button
                    type="button"
                    className="solid"
                    onClick={handleTranslate}
                    disabled={percent !== null || loadingTrackId !== null}
                  >
                    {percent === null
                      ? isId
                        ? "Buat sub Indonesia (AI)"
                        : "Make Indonesian subtitles (AI)"
                      : `${isId ? "Menerjemahkan" : "Translating"} ${percent}%`}
                  </button>
                  <p className="dim">
                    {isId
                      ? `Diterjemahkan dari ${translateFrom?.label ?? "sub Inggris"}. Hasil AI bisa keliru.`
                      : `Translated from ${translateFrom?.label ?? "the English subtitles"}. AI can make mistakes.`}
                  </p>
                </div>
              )}

              <p role="status" className={tracks.length > 0 ? "sr-only" : undefined}>
                {isSearching || searchedFor !== searchKey
                  ? isId
                    ? `Mencari subtitle ${languageName(lang)}…`
                    : `Searching ${languageName(lang)} subtitles…`
                  : searchFailed
                    ? isId
                      ? "Pencarian gagal. Periksa koneksi, lalu coba lagi."
                      : "Search failed. Check your connection, then try again."
                    : tracks.length > 0
                      ? isId
                        ? `${tracks.length} subtitle ditemukan`
                        : `${tracks.length} subtitles found`
                      : isId
                        ? `Tidak ada subtitle ${languageName(lang)} untuk judul ini. Coba bahasa lain atau pakai file sendiri.`
                        : `No ${languageName(lang)} subtitles for this title. Try another language or use your own file.`}
              </p>
              {searchFailed && (
                <button type="button" className="solid" onClick={handleSearch}>
                  {isId ? "Cari lagi" : "Search again"}
                </button>
              )}

              {tracks.length > 0 && (
                <ul className="hs">
                  {tracks.map((track, idx) => {
                    const used = source?.label === trackLabel(track, idx);
                    return (
                      <li key={`${track.id}-${idx}`}>
                        <button
                          type="button"
                          aria-pressed={used}
                          disabled={loadingTrackId !== null}
                          onClick={() => handleSelectTrack(track, idx)}
                        >
                          <span>
                            <b title={track.release}>
                              {track.release ?? `${languageName(track.lang)} ${idx + 1}`}
                            </b>
                            <small className="dim">
                              {loadingTrackId === track.id
                                ? isId
                                  ? "Memuat…"
                                  : "Loading…"
                                : `${languageName(track.lang)}, ${sourceName(track)}`}
                            </small>
                          </span>
                          {used && <Check className="h-5 w-5" strokeWidth={1.75} />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".srt,.vtt,text/vtt,text/plain"
                className="hidden"
                onChange={handleFileChange}
              />
              <button type="button" className="soft" onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-5 w-5" strokeWidth={1.75} />
                {isId ? "Pakai file .srt atau .vtt" : "Use a .srt or .vtt file"}
              </button>
            </div>

            <div className="pkr">
              <p className={getSubtitleSizeClass(size)} aria-hidden="true">
                {sample}
              </p>
              <SubtitleSizePicker size={size} onSizeChange={onSizeChange} />
            </div>
          </div>
        </DialogFull>
      </Dialog>
    </>
  );
}

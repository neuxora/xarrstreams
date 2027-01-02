import * as React from "react";
import { Minus, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/layout/LanguageProvider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

interface SubtitleSyncSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mediaType: MediaType;
  id: number;
  title: string;
  season?: number;
  episode?: number;
  activeLabel: string | null;
  cueCount: number;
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

const SIZE_OPTIONS: Array<{
  value: SubtitleSize;
  px: number;
  id: string;
  en: string;
}> = [
  { value: "sm", px: 17, id: "Kecil", en: "Small" },
  { value: "md", px: 22, id: "Normal", en: "Normal" },
  { value: "lg", px: 28, id: "Besar", en: "Large" },
  { value: "xl", px: 36, id: "Ekstra", en: "Extra" },
];

export function SubtitleSyncSheet({
  open,
  onOpenChange,
  mediaType,
  id,
  title,
  season = 1,
  episode = 1,
  activeLabel,
  cueCount,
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
  backdropUrl,
}: SubtitleSyncSheetProps) {
  const isId = useI18n().locale === "id";
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [tracks, setTracks] = React.useState<SubtitleTrack[]>([]);
  const [isSearching, setIsSearching] = React.useState(false);
  const [hasSearched, setHasSearched] = React.useState(false);
  const [loadingTrackId, setLoadingTrackId] = React.useState<string | null>(null);
  const [offsetDraft, setOffsetDraft] = React.useState(offsetSec.toFixed(1));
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

  React.useEffect(() => {
    setOffsetDraft(offsetSec.toFixed(1));
  }, [offsetSec]);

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
    setHasSearched(false);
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

  const handleSearch = React.useCallback(async () => {
    setIsSearching(true);
    setHasSearched(true);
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
      const list = rankSubtitleTracks(found, lang);
      setTracks(list);
      if (list.length === 0) {
        toast.info("Subtitle tidak ditemukan. Coba upload file .srt atau .vtt.");
      }
    } catch {
      toast.error("Gagal mencari subtitle otomatis.");
    } finally {
      setIsSearching(false);
    }
  }, [episode, id, lang, mediaType, season]);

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
        const providerName =
          track.source === "wyzie" ? "Wyzie Subs" : "OpenSubtitles";
        const label = `${track.langLabel} #${index + 1} (${providerName})`;
        onLoadCues(cues, label);
        onEnabledChange(true);
        toast.success(`Subtitle dimuat: ${label}`);
        const loaded = { cues, label, lang: track.lang };
        setSource(loaded);
        keep({ source: loaded, cues, label });
        return loaded;
      } catch {
        toast.error("Gagal mengunduh file subtitle.");
        return null;
      } finally {
        setLoadingTrackId(null);
      }
    },
    [keep, onEnabledChange, onLoadCues, stopTranslation, storeKey]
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
        toast.success(`Subtitle lokal dimuat (${cues.length} baris).`);
      } catch {
        toast.error("Gagal membaca file subtitle.");
      }
    },
    [keep, onEnabledChange, onLoadCues, stopTranslation]
  );

  const englishIndex = tracks.findIndex((track) => track.lang === "en");
  const canTranslate = source
    ? source.lang !== "id"
    : englishIndex >= 0 && !tracks.some((track) => track.lang === "id");

  const handleTranslate = async () => {
    if (!source) {
      const english = tracks.filter((track) => track.lang === "en").slice(0, 8);
      setLoadingTrackId(english[0].id);
      const files = await Promise.all(english.map((track) => downloadCues(track).catch(() => [])));
      const best = pickByTiming(files);
      if (!(await handleSelectTrack(english[best], tracks.indexOf(english[best]), files[best]))) return;
    }
    const saved = savedRef.current;
    if (saved) await runTranslation(saved, saved.translation?.title ?? title);
  };

  const applyOffsetInput = () => {
    const parsed = Number(offsetDraft.replace(",", "."));
    if (!Number.isFinite(parsed)) {
      setOffsetDraft(offsetSec.toFixed(1));
      return;
    }
    const clamped = Math.max(-300, Math.min(300, Math.round(parsed * 10) / 10));
    onOffsetChange(clamped);
    setOffsetDraft(clamped.toFixed(1));
  };

  const sourceName = (track: SubtitleTrack) =>
    track.source === "wyzie" ? "Wyzie Subs" : "OpenSubtitles";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogFull side>
        <div className="sb">
          <div className="pv" aria-hidden="true">
            {backdropUrl && <img src={backdropUrl} alt="" />}
            <p className={getSubtitleSizeClass(size)}>
              {isId ? "Contoh teks subtitle di layar" : "This is how subtitles look"}
            </p>
          </div>

          <DialogTitle className="head">Subtitle</DialogTitle>

          <div className="ln">
            <span>
              <b>
                {activeLabel ||
                  (isId ? "Belum ada subtitle" : "No subtitles loaded")}
              </b>
              {cueCount > 0 && (
                <small className="dim num">
                  {cueCount} {isId ? "baris, video di detik" : "lines, video at second"}{" "}
                  {Math.floor(currentTimeSec)}
                </small>
              )}
            </span>
            {cueCount > 0 && (
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={isId ? "Tampilkan subtitle" : "Show subtitles"}
                  className="sw"
                  onClick={() => onEnabledChange(!enabled)}
                >
                  <i />
                </button>
                <button
                  type="button"
                  className="ic"
                  onClick={() => {
                    stopTranslation();
                    setSource(null);
                    savedRef.current = null;
                    deleteSavedSubtitle(storeKey);
                    onClearCues();
                  }}
                  aria-label={isId ? "Hapus subtitle" : "Remove subtitles"}
                >
                  <Trash2 className="h-5 w-5" strokeWidth={1.75} />
                </button>
              </span>
            )}
          </div>
          {currentTimeSec <= 0 && cueCount > 0 && (
            <p>
              {isId
                ? "Putar videonya dulu supaya subtitle ikut berjalan."
                : "Play the video first so the subtitles can follow it."}
            </p>
          )}

          <h3>{isId ? "Geser waktu" : "Shift timing"}</h3>
          <div className="wk">
            <button
              type="button"
              className="ic"
              aria-label={isId ? "Percepat 0,5 detik" : "0.5 seconds earlier"}
              onClick={() => onOffsetChange(Math.round((offsetSec - 0.5) * 10) / 10)}
            >
              <Minus className="h-5 w-5" />
            </button>
            <input
              type="text"
              inputMode="decimal"
              className="num"
              aria-label={isId ? "Geser dalam detik" : "Shift in seconds"}
              value={offsetDraft}
              onChange={(e) => setOffsetDraft(e.target.value)}
              onBlur={applyOffsetInput}
              onKeyDown={(e) => {
                if (e.key === "Enter") applyOffsetInput();
              }}
            />
            <button
              type="button"
              className="ic"
              aria-label={isId ? "Lambatkan 0,5 detik" : "0.5 seconds later"}
              onClick={() => onOffsetChange(Math.round((offsetSec + 0.5) * 10) / 10)}
            >
              <Plus className="h-5 w-5" />
            </button>
            <button
              type="button"
              className="ic"
              onClick={() => onOffsetChange(0)}
              aria-label={isId ? "Kembalikan ke 0" : "Reset to 0"}
            >
              <RotateCcw className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
          <p className="dim">
            {isId
              ? "Dalam detik. Saat menonton, tekan G untuk lebih cepat atau H untuk lebih lambat."
              : "In seconds. While watching, press G for earlier or H for later."}
          </p>

          <h3>{isId ? "Ukuran" : "Size"}</h3>
          <div className="uk">
            {SIZE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={size === opt.value}
                onClick={() => onSizeChange(opt.value)}
              >
                <b style={{ fontSize: opt.px }} aria-hidden="true">
                  Aa
                </b>
                <small>{opt[isId ? "id" : "en"]}</small>
              </button>
            ))}
          </div>

          <h3>{isId ? "Cari subtitle" : "Find subtitles"}</h3>
          <div className="cr">
            <Select value={lang} onValueChange={onLangChange}>
              <SelectTrigger
                className="pick"
                aria-label={isId ? "Bahasa subtitle" : "Subtitle language"}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SUBTITLE_LANGUAGES.map((entry) => (
                  <SelectItem key={entry.code} value={entry.code}>
                    {entry.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <button
              type="button"
              className="solid"
              onClick={handleSearch}
              disabled={isSearching}
            >
              {isSearching ? (isId ? "Mencari…" : "Searching…") : isId ? "Cari" : "Search"}
            </button>
          </div>

          {hasSearched && !isSearching && tracks.length === 0 && (
            <p>
              {isId
                ? "Tidak ada subtitle untuk judul ini. Coba bahasa lain atau pakai file sendiri."
                : "No subtitles for this title. Try another language or use your own file."}
            </p>
          )}
          {canTranslate && percent !== 100 && (
            <>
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
              <p className="dim" role="status">
                {percent === null
                  ? isId
                    ? `Diterjemahkan dari ${source?.label ?? "sub Inggris"}. Hasil AI bisa keliru.`
                    : `Translated from ${source?.label ?? "the English subtitles"}. AI can make mistakes.`
                  : isId
                    ? "Panel ini boleh ditutup. Bagian yang belum selesai tampil dalam bahasa aslinya."
                    : "You can close this panel. Unfinished parts show in the original language."}
              </p>
            </>
          )}
          {tracks.length > 0 && (
            <p className="dim">
              {isId
                ? "Tidak sinkron? Pilih rilis lain, atau geser waktunya di atas."
                : "Out of sync? Pick another release, or shift the timing above."}
            </p>
          )}
          {tracks.length > 0 && (
            <ul className="hs">
              {tracks.map((track, idx) => (
                <li key={`${track.id}-${idx}`}>
                  <button
                    type="button"
                    disabled={loadingTrackId === track.id}
                    onClick={() => handleSelectTrack(track, idx)}
                  >
                    {track.langLabel} {idx + 1}
                    <small className="dim min-w-0 truncate" title={track.release}>
                      {loadingTrackId === track.id
                        ? isId
                          ? "Memuat…"
                          : "Loading…"
                        : (track.release ?? sourceName(track))}
                    </small>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".srt,.vtt,text/vtt,text/plain"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            className="soft"
            onClick={() => fileInputRef.current?.click()}
          >
            {isId ? "Pakai file .srt atau .vtt" : "Use a .srt or .vtt file"}
          </button>
        </div>
      </DialogFull>
    </Dialog>
  );
}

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
import {
  fetchOpenSubtitlesTracks,
  getSubtitleSizeClass,
  MAX_SUBTITLE_FILE_BYTES,
  parseSubtitleText,
  rankSubtitleTracks,
  SUBTITLE_LANGUAGES,
  type SubtitleCue,
  type SubtitleSize,
  type SubtitleTrack,
} from "@/lib/subtitles";

interface SubtitleSyncSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mediaType: "movie" | "tv";
  id: number;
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

  React.useEffect(() => {
    setOffsetDraft(offsetSec.toFixed(1));
  }, [offsetSec]);

  React.useEffect(() => {
    setTracks([]);
    setHasSearched(false);
  }, [mediaType, id, season, episode]);

  const handleSearch = React.useCallback(async () => {
    setIsSearching(true);
    setHasSearched(true);
    try {
      const params = new URLSearchParams({
        mediaType,
        id: String(id),
        lang,
      });
      if (mediaType === "tv") {
        params.set("season", String(season));
        params.set("episode", String(episode));
      }
      const res = await fetch(`/api/subtitles/search?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        imdbId: string | null;
        tracks?: SubtitleTrack[];
      };
      const found = Array.isArray(data.tracks) ? data.tracks : [];
      if (data.imdbId) {
        try {
          found.push(
            ...(await fetchOpenSubtitlesTracks(mediaType, data.imdbId, season, episode))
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
    async (track: SubtitleTrack, index: number) => {
      setLoadingTrackId(track.id);
      try {
        const res = await fetch(
          `/api/subtitles/fetch?url=${encodeURIComponent(track.url)}`
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const text = await res.text();
        const cues = parseSubtitleText(text);
        if (cues.length === 0) {
          toast.error("File subtitle kosong atau format tidak didukung.");
          return;
        }
        const providerName =
          track.source === "wyzie" ? "Wyzie Subs" : "OpenSubtitles";
        const label = `${track.langLabel} #${index + 1} (${providerName})`;
        onLoadCues(cues, label);
        onEnabledChange(true);
        toast.success(`Subtitle dimuat: ${label}`);
      } catch {
        toast.error("Gagal mengunduh file subtitle.");
      } finally {
        setLoadingTrackId(null);
      }
    },
    [onEnabledChange, onLoadCues]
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
        onLoadCues(cues, file.name);
        onEnabledChange(true);
        toast.success(`Subtitle lokal dimuat (${cues.length} baris).`);
      } catch {
        toast.error("Gagal membaca file subtitle.");
      }
    },
    [onEnabledChange, onLoadCues]
  );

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
                  onClick={onClearCues}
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
                    <small className="dim">
                      {loadingTrackId === track.id
                        ? isId
                          ? "Memuat…"
                          : "Loading…"
                        : sourceName(track)}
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

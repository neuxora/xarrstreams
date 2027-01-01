"use client";

import * as React from "react";
import {
  Captions,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  fetchOpenSubtitlesTracks,
  formatOffsetSec,
  MAX_SUBTITLE_FILE_BYTES,
  parseSubtitleText,
  rankSubtitleTracks,
  SUBTITLE_LANGUAGES,
  type SubtitleCue,
  type SubtitleSize,
  type SubtitleTrack,
} from "@/lib/subtitles";
import { cn } from "@/lib/utils";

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
}

const SIZE_OPTIONS: Array<{ value: SubtitleSize; label: string }> = [
  { value: "sm", label: "Kecil" },
  { value: "md", label: "Normal" },
  { value: "lg", label: "Besar" },
  { value: "xl", label: "Ekstra" },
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
}: SubtitleSyncSheetProps) {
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

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto border-white/10 bg-[#0F0F12] text-[#FAFAFA] sm:max-w-md"
      >
        <SheetHeader className="space-y-1.5 text-left">
          <SheetTitle className="flex items-center gap-2 text-[#FAFAFA]">
            <Captions className="h-5 w-5 text-[#E11D48]" strokeWidth={1.75} />
            Subtitle Sync Overlay
          </SheetTitle>
          <SheetDescription className="text-xs text-[#A1A1AA]">
            Upload file .srt/.vtt atau cari dari OpenSubtitles, lalu geser timing
            hingga pas. Matikan subtitle bawaan iframe dan gunakan tombol
            Fullscreen XarrStreams agar overlay tetap tampil.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Active Subtitle Status */}
          <div className="rounded-xl border border-white/[0.08] bg-[#18181B] p-3.5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA]">
                  Status Overlay
                </p>
                <p className="truncate text-sm font-medium text-[#FAFAFA]">
                  {activeLabel ? activeLabel : "Belum ada subtitle dimuat"}
                </p>
                {cueCount > 0 && (
                  <p className="text-xs text-[#A1A1AA]">
                    {cueCount} baris • Waktu video: {Math.floor(currentTimeSec)}s
                  </p>
                )}
              </div>
              {cueCount > 0 && (
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={enabled ? "default" : "secondary"}
                    className="h-8 px-2.5 text-xs"
                    onClick={() => onEnabledChange(!enabled)}
                  >
                    {enabled ? "ON" : "OFF"}
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-[#A1A1AA] hover:text-[#EF4444]"
                    onClick={onClearCues}
                    aria-label="Hapus subtitle"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>

            {currentTimeSec <= 0 && cueCount > 0 && (
              <p className="rounded-lg border border-[#FACC15]/25 bg-[#FACC15]/10 px-2.5 py-1.5 text-[11px] text-[#FDE047]">
                Putar video terlebih dahulu agar event waktu sinkron dari server
                mulai masuk.
              </p>
            )}
          </div>

          {/* Timing Offset Controls */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#FAFAFA]">
                Sinkronisasi Timing (Offset)
              </span>
              <span className="text-xs font-mono text-[#F7F4EF]">
                {formatOffsetSec(offsetSec)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="h-11 flex-1"
                onClick={() =>
                  onOffsetChange(Math.round((offsetSec - 0.5) * 10) / 10)
                }
              >
                <Minus className="h-3.5 w-3.5" />
                0.5s
              </Button>
              <input
                type="text"
                inputMode="decimal"
                aria-label="Offset detik subtitle"
                value={offsetDraft}
                onChange={(e) => setOffsetDraft(e.target.value)}
                onBlur={applyOffsetInput}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    applyOffsetInput();
                  }
                }}
                className="h-11 w-20 rounded-lg border border-white/10 bg-[#09090B] px-2 text-center font-mono text-xs text-[#FAFAFA] focus:border-[#F7F4EF] focus:outline-none"
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="h-11 flex-1"
                onClick={() =>
                  onOffsetChange(Math.round((offsetSec + 0.5) * 10) / 10)
                }
              >
                <Plus className="h-3.5 w-3.5" />
                0.5s
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-11 w-11 shrink-0"
                onClick={() => onOffsetChange(0)}
                aria-label="Reset offset ke 0"
                title="Reset 0.0s"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </div>
            <p className="text-[11px] text-[#A1A1AA]">
              Shortcut keyboard saat menonton: tekan G untuk -0.5s (percepat)
              atau H untuk +0.5s (tunda).
            </p>
          </div>

          {/* Font Size Selector */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#FAFAFA]">
              Ukuran Teks
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {SIZE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={size === opt.value}
                  onClick={() => onSizeChange(opt.value)}
                  className={cn(
                    "min-h-[44px] whitespace-nowrap rounded-lg border px-2 py-1 text-xs font-medium transition-colors cursor-pointer",
                    size === opt.value
                      ? "border-[#F7F4EF] bg-[#F7F4EF] text-[#09090B]"
                      : "border-white/[0.08] bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Local Upload */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#FAFAFA]">
              Upload File Lokal (.srt / .vtt)
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".srt,.vtt,text/vtt,text/plain"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full justify-center gap-2 border-dashed border-white/20 bg-[#18181B] hover:border-white/40"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
              Pilih File Subtitle
            </Button>
          </div>

          {/* Online Search */}
          <div className="space-y-3">
            <span className="text-xs font-medium text-[#FAFAFA]">
              Cari Otomatis (Wyzie Subs & OpenSubtitles)
            </span>
            <div className="flex items-center gap-2">
              <Select value={lang} onValueChange={onLangChange}>
                <SelectTrigger className="h-10 flex-1 border-white/10 bg-[#18181B] text-xs">
                  <SelectValue placeholder="Pilih bahasa" />
                </SelectTrigger>
                <SelectContent className="border-white/10 bg-[#18181B] text-[#FAFAFA]">
                  {SUBTITLE_LANGUAGES.map((entry) => (
                    <SelectItem
                      key={entry.code}
                      value={entry.code}
                      className="text-xs"
                    >
                      {entry.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                className="h-10 shrink-0 gap-1.5"
                onClick={handleSearch}
                disabled={isSearching}
              >
                {isSearching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Cari
              </Button>
            </div>

            {hasSearched && !isSearching && tracks.length === 0 && (
              <p className="rounded-lg border border-white/[0.08] bg-[#18181B] p-3 text-xs text-[#A1A1AA]">
                Tidak ada subtitle ditemukan untuk judul ini. Coba upload file
                lokal .srt atau .vtt.
              </p>
            )}

            {tracks.length > 0 && (
              <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                {tracks.map((track, idx) => {
                  const isLoading = loadingTrackId === track.id;
                  return (
                    <button
                      key={`${track.id}-${idx}`}
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleSelectTrack(track, idx)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#18181B] px-3 py-2 text-left text-xs transition-colors hover:border-white/25 hover:bg-[#222227] cursor-pointer disabled:opacity-60"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#FAFAFA]">
                          {track.langLabel} #{idx + 1}
                        </p>
                        <p className="text-[11px] text-[#A1A1AA]">
                          {track.lang.toUpperCase()} •{" "}
                          {track.source === "wyzie" ? "Wyzie Subs" : "OpenSubtitles"}
                        </p>
                      </div>
                      {isLoading ? (
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#E11D48]" />
                      ) : (
                        <span className="shrink-0 rounded bg-white/10 px-2 py-0.5 text-[10px] font-medium text-[#FAFAFA]">
                          Pakai
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

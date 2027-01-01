export interface SubtitleCue {
  id: number;
  startTime: number;
  endTime: number;
  text: string;
}

export interface SubtitleTrack {
  id: string;
  lang: string;
  langLabel: string;
  url: string;
  source: "opensubtitles" | "wyzie" | "local";
}

export type SubtitleSize = "sm" | "md" | "lg" | "xl";

export interface SubtitlePreferences {
  size: SubtitleSize;
  lang: string;
}

export const DEFAULT_SUBTITLE_PREFS: SubtitlePreferences = {
  size: "md",
  lang: "id",
};

export const SUBTITLE_LANGUAGES: Array<{
  code: string;
  iso3: string[];
  label: string;
}> = [
  { code: "id", iso3: ["ind", "id"], label: "Bahasa Indonesia" },
  { code: "en", iso3: ["eng", "en"], label: "English" },
  { code: "ms", iso3: ["may", "msa", "zsm", "ms"], label: "Bahasa Melayu" },
  { code: "ja", iso3: ["jpn", "ja"], label: "Japanese" },
  { code: "ko", iso3: ["kor", "ko"], label: "Korean" },
  { code: "zh", iso3: ["chi", "zho", "zh", "zht", "zhs"], label: "Chinese" },
  { code: "es", iso3: ["spa", "es"], label: "Spanish" },
  { code: "fr", iso3: ["fre", "fra", "fr"], label: "French" },
  { code: "de", iso3: ["ger", "deu", "de"], label: "German" },
  { code: "pt", iso3: ["por", "pt", "pob"], label: "Portuguese" },
  { code: "ar", iso3: ["ara", "ar"], label: "Arabic" },
  { code: "th", iso3: ["tha", "th"], label: "Thai" },
  { code: "vi", iso3: ["vie", "vi"], label: "Vietnamese" },
];

export function normalizeSubtitleLangCode(raw: string): string {
  const lower = (raw || "").trim().toLowerCase();
  for (const entry of SUBTITLE_LANGUAGES) {
    if (entry.code === lower || entry.iso3.includes(lower)) {
      return entry.code;
    }
  }
  return lower.slice(0, 3) || "und";
}

export function getSubtitleLanguageLabel(raw: string): string {
  const lower = (raw || "").trim().toLowerCase();
  for (const entry of SUBTITLE_LANGUAGES) {
    if (entry.code === lower || entry.iso3.includes(lower)) {
      return entry.label;
    }
  }
  return raw ? raw.toUpperCase() : "Unknown";
}

/**
 * Dipanggil dari browser, bukan server: OpenSubtitles membatasi permintaan per IP, dan IP keluar
 * Worker dipakai bersama banyak situs sehingga selalu dijawab 429.
 */
export async function fetchOpenSubtitlesTracks(
  mediaType: "movie" | "tv",
  imdbId: string,
  season: number,
  episode: number
): Promise<SubtitleTrack[]> {
  const path =
    mediaType === "movie" ? `movie/${imdbId}` : `series/${imdbId}:${season}:${episode}`;
  const res = await fetch(`https://opensubtitles-v3.strem.io/subtitles/${path}.json`, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`OpenSubtitles HTTP ${res.status}`);

  const json = (await res.json()) as {
    subtitles?: Array<{ id?: string; url?: string; lang?: string } | null>;
  };
  const items = Array.isArray(json.subtitles) ? json.subtitles : [];
  return items.flatMap((item, index) => {
    if (typeof item?.url !== "string" || !item.url.startsWith("https://")) return [];
    const lang = normalizeSubtitleLangCode(item.lang || "");
    return {
      id: `os-${item.id || `${lang}-${index + 1}`}`,
      lang,
      langLabel: getSubtitleLanguageLabel(item.lang || lang),
      url: item.url,
      source: "opensubtitles" as const,
    };
  });
}

/** Bahasa pilihan dulu, lalu Indonesia, Inggris, Melayu, sisanya. Maksimal 60. */
export function rankSubtitleTracks(tracks: SubtitleTrack[], lang: string): SubtitleTrack[] {
  const order = [normalizeSubtitleLangCode(lang), "id", "en", "ms"];
  const score = (track: SubtitleTrack) => {
    const rank = order.indexOf(track.lang);
    return (rank < 0 ? order.length : rank) * 2 + (track.source === "wyzie" ? 0 : 1);
  };
  return [...tracks]
    .sort((a, b) => score(a) - score(b) || a.langLabel.localeCompare(b.langLabel))
    .slice(0, 60);
}

export function parseTimestampToSeconds(raw: string): number | null {
  const cleaned = raw.trim().replace(",", ".");
  const match = cleaned.match(/^(?:(\d{1,3}):)?(\d{1,2}):(\d{1,2})\.(\d{1,3})$/);
  if (!match) return null;

  const hours = match[1] ? Number(match[1]) : 0;
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const msRaw = match[4];
  const ms = Number(msRaw.padEnd(3, "0"));

  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes) ||
    !Number.isFinite(seconds) ||
    !Number.isFinite(ms)
  ) {
    return null;
  }

  return hours * 3600 + minutes * 60 + seconds + ms / 1000;
}

function sanitizeCueText(raw: string): string {
  return raw
    // Remove ASS/SSA override tags like {\an8} or {\pos(1,2)}
    .replace(/\{\\[^}]*\}/g, "")
    // Remove HTML/VTT styling tags like <i>, <font color="...">, <c.yellow>
    .replace(/<[^>]+>/g, "")
    // Decode common HTML entities
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    // Clean excess spaces per line
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line) => line.length > 0)
    .join("\n")
    .trim();
}

export function parseSubtitleText(raw: string): SubtitleCue[] {
  if (!raw || typeof raw !== "string") return [];

  const normalized = raw
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");

  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];
  let nextId = 1;

  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trimEnd());
    if (lines.length === 0) continue;

    const firstTrimmed = lines[0].trim();
    if (
      firstTrimmed.startsWith("WEBVTT") ||
      firstTrimmed.startsWith("NOTE") ||
      firstTrimmed.startsWith("STYLE") ||
      firstTrimmed.startsWith("REGION")
    ) {
      continue;
    }

    const timingIndex = lines.findIndex((line) => line.includes("-->"));
    if (timingIndex === -1) continue;

    const timingLine = lines[timingIndex];
    const [startRaw, endAndSettingsRaw] = timingLine.split("-->");
    if (!startRaw || !endAndSettingsRaw) continue;

    const endRaw = endAndSettingsRaw.trim().split(/\s+/)[0];
    const startTime = parseTimestampToSeconds(startRaw);
    const endTime = parseTimestampToSeconds(endRaw);

    if (startTime === null || endTime === null || endTime <= startTime) {
      continue;
    }

    const textRaw = lines.slice(timingIndex + 1).join("\n");
    const text = sanitizeCueText(textRaw);
    if (!text) continue;

    cues.push({
      id: nextId++,
      startTime,
      endTime,
      text,
    });
  }

  cues.sort((a, b) => a.startTime - b.startTime || a.endTime - b.endTime);
  return cues;
}

/**
 * Returns cues active at `currentTimeSec` adjusted by `offsetSec`.
 * Positive offset delays subtitles (appear later), matching VLC/mpv convention.
 * Negative offset advances subtitles (appear earlier).
 */
export function findActiveCues(
  cues: SubtitleCue[],
  currentTimeSec: number,
  offsetSec = 0
): SubtitleCue[] {
  if (cues.length === 0 || !Number.isFinite(currentTimeSec)) return [];
  const targetTime = currentTimeSec - offsetSec;
  if (targetTime < 0) return [];

  // Binary search for the rightmost cue with startTime <= targetTime
  let low = 0;
  let high = cues.length - 1;
  let pivot = -1;

  while (low <= high) {
    const mid = (low + high) >> 1;
    if (cues[mid].startTime <= targetTime) {
      pivot = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  if (pivot === -1) return [];

  const active: SubtitleCue[] = [];
  // Scan backwards for overlapping cues (limit window for performance)
  const minIndex = Math.max(0, pivot - 12);
  for (let i = pivot; i >= minIndex; i--) {
    const cue = cues[i];
    if (cue.startTime <= targetTime && targetTime <= cue.endTime) {
      active.unshift(cue);
    }
  }

  return active;
}

export function formatOffsetSec(offsetSec: number): string {
  const rounded = Math.round(offsetSec * 10) / 10;
  if (Object.is(rounded, -0) || rounded === 0) return "0.0s";
  return `${rounded > 0 ? "+" : ""}${rounded.toFixed(1)}s`;
}

export function getSubtitleSizeClass(size: SubtitleSize): string {
  switch (size) {
    case "sm":
      return "text-xs sm:text-sm md:text-base";
    case "lg":
      return "text-base sm:text-xl md:text-2xl";
    case "xl":
      return "text-lg sm:text-2xl md:text-3xl";
    case "md":
    default:
      return "text-sm sm:text-base md:text-xl";
  }
}

export const MAX_SUBTITLE_FILE_BYTES = 5 * 1024 * 1024;

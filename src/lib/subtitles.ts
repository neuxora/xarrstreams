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
  /** Nama rilis video asal subtitle, petunjuk apakah waktunya cocok. */
  release?: string;
  fileName?: string;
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
    subtitles?: Array<{
      id?: string;
      url?: string;
      lang?: string;
      movieReleaseName?: string;
      subtitleFileName?: string;
    } | null>;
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
      release: item.movieReleaseName || item.subtitleFileName || undefined,
      fileName: item.subtitleFileName || undefined,
    };
  });
}

const toWords = (text: string) => text.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];

/** Apakah nama rilis memuat judul ini, walau terjemahan judulnya sedikit berbeda. */
function hasTitle(track: SubtitleTrack, title: string): boolean {
  const wanted = new Set(toWords(title));
  const found = new Set(toWords(`${track.release} ${track.fileName}`));
  return wanted.size > 0 && [...wanted].filter((word) => found.has(word)).length / wanted.size >= 0.6;
}

/** "Demon Slayer: Hashira Training Arc" menjadi "Hashira Training Arc". "Season 2" bukan nama arc. */
const toArcTitles = (titles: string[]) =>
  titles
    .flatMap((title) => title.split(/:\s+/).slice(1))
    .filter((arc) => !/\b(season|part|cour)\b/i.test(arc));

/**
 * Nomor musim anime di OpenSubtitles bisa bergeser satu dari TVDB, sehingga nomor yang sama berisi
 * musim lain. Nama arc paling bisa dipercaya: judul episode kadang ikut file yang salah tempat.
 */
export async function fetchAnimeTracks(params: {
  imdbId: string;
  season: number;
  episode: number;
  titles: string[];
  episodeTitle?: string;
}): Promise<SubtitleTrack[]> {
  const { imdbId, season, episode, titles, episodeTitle = "" } = params;
  const seasons = await Promise.all([
    fetchOpenSubtitlesTracks("tv", imdbId, season, episode),
    ...[season - 1, season + 1]
      .filter((number) => number > 0)
      .map((number) => fetchOpenSubtitlesTracks("tv", imdbId, number, episode).catch(() => [])),
  ]);
  const arcs = toArcTitles(titles);
  const isArc = (track: SubtitleTrack) => arcs.some((arc) => hasTitle(track, arc));
  const isEpisode = (track: SubtitleTrack) => hasTitle(track, episodeTitle);
  const best =
    seasons.find((tracks) => tracks.some(isArc)) ??
    seasons.find((tracks) => tracks.some(isEpisode)) ??
    seasons[0];

  // Ada file Inggris milik anime lain. Bahasa lain dibiarkan karena judulnya sering diterjemahkan.
  const known = new Set(titles.flatMap(toWords));
  const isForeign = (track: SubtitleTrack) => {
    const name = track.release?.replace(/\[[^\]]*\]/g, "").match(/^(.*?)s\d+\W*e\d+/i)?.[1] ?? "";
    const [first] = toWords(name);
    return track.lang === "en" && known.size > 0 && first !== undefined && !known.has(first);
  };
  const score = (track: SubtitleTrack) => Number(isArc(track) || isEpisode(track));
  // Musim lain kadang memuat episode yang sama. Judul satu kata terlalu umum untuk dijadikan bukti.
  const others = new Set(toWords(episodeTitle)).size > 1
    ? seasons.filter((tracks) => tracks !== best).flat().filter(isEpisode)
    : [];
  return [...best, ...others]
    .filter((track) => !isForeign(track))
    .sort((a, b) => score(b) - score(a));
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

/** Indeks baris terakhir yang sudah dimulai pada `timeSec`, atau -1. */
export function lastStartedCue(cues: SubtitleCue[], timeSec: number): number {
  let low = 0;
  let high = cues.length - 1;
  let pivot = -1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (cues[mid].startTime <= timeSec) {
      pivot = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return pivot;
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

  const pivot = lastStartedCue(cues, targetTime);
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

export const TRANSLATE_PART = 50;

/**
 * Indeks file yang waktunya paling sama dengan file lain. File dari potongan video lain, episode
 * lain, atau yang hanya berisi teks papan akan berbeda sendiri. Seri dimenangkan file pertama.
 */
export function pickByTiming(files: SubtitleCue[][]): number {
  const agreement = (a: SubtitleCue[], b: SubtitleCue[]) =>
    a.filter((cue) => b.some((other) => Math.abs(other.startTime - cue.startTime) <= 0.6)).length /
    Math.max(a.length, b.length);
  const scores = files.map((file) =>
    file.length === 0
      ? -1
      : files.reduce(
          (sum, other) => (other === file || other.length === 0 ? sum : sum + agreement(file, other)),
          0
        )
  );
  return scores.indexOf(Math.max(...scores));
}

/** Awal tiap bagian: dari posisi menonton sampai akhir, lalu kembali ke bagian yang terlewat. */
export function translationOrder(cues: SubtitleCue[], timeSec: number): number[] {
  const starts: number[] = [];
  for (let i = 0; i < cues.length; i += TRANSLATE_PART) starts.push(i);
  const next = cues.findIndex((cue) => cue.endTime >= timeSec);
  const current = Math.floor(Math.max(0, next) / TRANSLATE_PART);
  return [...starts.slice(current), ...starts.slice(0, current)];
}

/** Isi satu bagian. Server memakai potongan yang sama untuk mencari bagian yang sudah tersimpan. */
export const translationPart = (texts: string[], start: number) => ({
  before: texts.slice(Math.max(0, start - 3), start),
  lines: texts.slice(start, start + TRANSLATE_PART),
});

export const countTranslationParts = (cues: unknown[]) => Math.ceil(cues.length / TRANSLATE_PART);

/**
 * Menerjemahkan bertahap. `onPart` menerima semua dialog, yang belum selesai masih bahasa asal.
 * `translated` dan `finished` dari `onPart` terakhir melanjutkan pekerjaan yang terputus.
 */
export async function translateCues(options: {
  cues: SubtitleCue[];
  title: string;
  /** Dibaca sebelum tiap bagian, supaya bagian yang sedang ditonton didahulukan walau penonton melompat. */
  getTimeSec: () => number;
  signal: AbortSignal;
  translated?: SubtitleCue[];
  finished?: number[];
  onPart: (cues: SubtitleCue[], finished: number[]) => void;
}): Promise<void> {
  const { cues, title, getTimeSec, signal, onPart } = options;
  const result = [...(options.translated ?? cues)];
  const finished = [...(options.finished ?? [])];
  const texts = cues.map((cue) => cue.text.slice(0, 500));
  const nextPart = () =>
    translationOrder(cues, getTimeSec()).find((start) => !finished.includes(start));

  const post = (body: object) =>
    fetch("/api/subtitles/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title.slice(0, 200), ...body }),
      signal,
    });
  const addPart = (from: number, lines: string[]) => {
    lines.forEach((text, i) => {
      result[from + i] = { ...cues[from + i], text };
    });
    finished.push(from);
  };

  // Satu permintaan untuk semua bagian yang pernah dibuat penonton lain. Kalau gagal, lanjut per bagian.
  if (countTranslationParts(cues) - finished.length > 1) {
    const ready = await post({ film: texts })
      .then(async (res) => (res.ok ? ((await res.json()) as { parts?: (string[] | null)[] }).parts : null))
      .catch(() => null);
    signal.throwIfAborted();
    const before = finished.length;
    ready?.forEach((lines, i) => {
      const from = i * TRANSLATE_PART;
      if (lines && !finished.includes(from)) addPart(from, lines);
    });
    if (finished.length > before) onPart([...result], [...finished]);
  }

  for (let start = nextPart(); start !== undefined; start = nextPart()) {
    const from = start;
    const request = () => post(translationPart(texts, from));
    let res = await request();
    // Model gratis kadang menjawab tidak lengkap, jadi dicoba sekali lagi.
    if (res.status === 502) res = await request();
    const data = (await res.json()) as { lines?: string[]; error?: string };
    if (!res.ok || !data.lines) throw new Error(data.error ?? `HTTP ${res.status}`);
    signal.throwIfAborted();
    addPart(from, data.lines);
    onPart([...result], [...finished]);
  }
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

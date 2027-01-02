import type { AppLocale } from "@/types/media";

export type DiscoverScope = "movie" | "tv" | "anime";
export type SentenceSlot = "type" | "genre" | "country" | "sort";

export const NEWEST_SORT = "primary_release_date.desc";
export const SENTENCE_SORTS = [
  "popularity.desc",
  "vote_average.desc",
  NEWEST_SORT,
];

type Words = Record<AppLocale, string>;

/** Nama genre TMDB dalam bentuk yang pas di tengah kalimat. */
export const GENRE_WORDS: Record<"movie" | "tv", Record<string, Words>> = {
  movie: {
    "28": { id: "aksi", en: "action" },
    "12": { id: "petualangan", en: "adventure" },
    "16": { id: "animasi", en: "animated" },
    "35": { id: "komedi", en: "comedy" },
    "80": { id: "kriminal", en: "crime" },
    "99": { id: "dokumenter", en: "documentary" },
    "18": { id: "drama", en: "drama" },
    "10751": { id: "keluarga", en: "family" },
    "14": { id: "fantasi", en: "fantasy" },
    "36": { id: "sejarah", en: "history" },
    "27": { id: "horor", en: "horror" },
    "10402": { id: "musik", en: "music" },
    "9648": { id: "misteri", en: "mystery" },
    "10749": { id: "romantis", en: "romance" },
    "878": { id: "fiksi ilmiah", en: "sci-fi" },
    "53": { id: "thriller", en: "thriller" },
    "10752": { id: "perang", en: "war" },
    "37": { id: "koboi", en: "western" },
  },
  tv: {
    "10759": { id: "aksi", en: "action" },
    "16": { id: "animasi", en: "animated" },
    "35": { id: "komedi", en: "comedy" },
    "80": { id: "kriminal", en: "crime" },
    "99": { id: "dokumenter", en: "documentary" },
    "18": { id: "drama", en: "drama" },
    "10751": { id: "keluarga", en: "family" },
    "10762": { id: "anak-anak", en: "kids" },
    "9648": { id: "misteri", en: "mystery" },
    "10765": { id: "fiksi ilmiah", en: "sci-fi" },
    "10764": { id: "realitas", en: "reality" },
    "10766": { id: "opera sabun", en: "soap" },
    "10767": { id: "bincang-bincang", en: "talk" },
    "10768": { id: "perang", en: "war" },
    "10763": { id: "berita", en: "news" },
    "37": { id: "koboi", en: "western" },
  },
};

// Film dan serial memakai nomor genre yang berbeda untuk hal yang sama.
const SAME_GENRE: Record<"movie" | "tv", Record<string, string>> = {
  tv: { "28": "10759", "12": "10759", "878": "10765", "14": "10765", "10752": "10768" },
  movie: { "10759": "28", "10765": "878", "10768": "10752" },
};

/** Genre yang sama pada jenis lain, atau "all" bila jenis itu tidak memilikinya. */
export function genreForScope(genre: string, scope: DiscoverScope): string {
  if (scope === "anime" || genre === "all") return genre;
  const mapped = SAME_GENRE[scope][genre] ?? genre;
  return GENRE_WORDS[scope][mapped] ? mapped : "all";
}

/** Potongan kalimat berurutan; nama slot diganti tombol kata oleh komponennya. */
export function sentenceParts(
  locale: AppLocale,
  scope: DiscoverScope
): { text: string; slot?: SentenceSlot }[] {
  const slots: SentenceSlot[] = ["type", "genre", "country", "sort"];
  const template =
    locale === "id"
      ? scope === "anime"
        ? "Saya mau nonton |type| yang |sort|."
        : "Saya mau nonton |type| |genre| dari |country| yang |sort|."
      : scope === "anime"
        ? "I want to watch |type| that is |sort|."
        : "I want to watch |genre| |type| from |country| that are |sort|.";
  return template.split("|").map((text) => ({
    text,
    slot: slots.find((slot) => slot === text),
  }));
}

/** Judul daftar, misalnya "Semua film horor dari Jepang". */
export function listHeading(
  locale: AppLocale,
  words: { type: string; genre?: string; country?: string }
): string {
  const { type, genre, country } = words;
  const from = country && (locale === "id" ? `dari ${country}` : `from ${country}`);
  const parts =
    locale === "id" ? ["Semua", type, genre, from] : ["All", genre, type, from];
  return parts.filter(Boolean).join(" ");
}

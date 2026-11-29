# System Architecture (v2)

Arsitektur teknis Next.js (App Router) + TypeScript untuk XarrStreams (platform streaming & download) bergaya [7Movies](https://7movies.ws) dengan [VidRift](https://vidrift.net/docs#notes), [Streamrip](https://streamrip.fun), dan stack UI/UX Anti-AI-Slop.

---

## 1. Tech Stack

| Layer | Teknologi | Peran |
| :--- | :--- | :--- |
| **Framework** | Next.js 15+ (App Router) + TypeScript | SSR/RSC menjaga `TMDB_API_KEY` tetap di server, routing dinamis, dan caching ISR. |
| **UI Primitives & Styling** | [shadcn/ui](https://github.com/shadcn-ui/ui) + [Radix UI](https://github.com/radix-ui/primitives) + [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) + [Lucide](https://github.com/lucide-icons/lucide) | Fondasi komponen aksesibel, responsif, dan seragam. |
| **Interaksi & Motion** | [Motion](https://github.com/motiondivision/motion), [Magic UI](https://github.com/magicuidesign/magicui), [Embla Carousel](https://github.com/davidjerleke/embla-carousel), [Floating UI](https://github.com/floating-ui/floating-ui), [cmdk](https://github.com/dip/cmdk), Sonner, [dnd kit](https://dndkit.com/), Recharts | Micro-interactions, galeri swipeable, pencarian `⌘K`, toast, drag-reorder `My List`, dan visualisasi statistik. |
| **Media & Download** | [VidRift](https://vidrift.net/docs#notes) & [Streamrip](https://streamrip.fun) | Streaming adaptif via iframe + `postMessage`, serta halaman unduhan multi-mirror. |
| **Metadata** | TMDB REST API v3 & AniList GraphQL API | Katalog film, serial TV, anime, dan ID kanonik (plus fallback CORS AniList di browser). |
| **Hosting & Edge** | Cloudflare Workers (`@opennextjs/cloudflare`) + Neon Postgres | Runtime OpenNext dengan Smart Placement, ISR 12–24 jam, `public/_headers`, dan `Cloudflare-CDN-Cache-Control`. |
| **QA & Validation** | Storybook, [axe-core](https://github.com/dequelabs/axe-core), Playwright | Dokumentasi state komponen, audit aksesibilitas otomatis, dan E2E testing lintas browser. |

---

## 2. Struktur Direktori Proyek

```text
src/
├── app/
│   ├── layout.tsx                              # Root layout (Fonts, Navbar, CommandSearch, Sonner Toaster, Footer)
│   ├── page.tsx                                # Home (Hero, Continue Watching, Top 10, Embla Carousels)
│   ├── movies/page.tsx                         # Katalog Film
│   ├── tv/page.tsx                             # Katalog Serial TV
│   ├── anime/page.tsx                          # Anime Hub (Airing, Seasonal, Studio — lihat ANIME_HUB.md)
│   ├── discover/page.tsx                       # Filter & eksplorasi multi-parameter (ISR + client filter)
│   ├── upcoming/page.tsx                       # Release Calendar film & serial TV mendatang
│   ├── collection/[id]/page.tsx                # Saga & franchise collection detail
│   ├── hub/[slug]/page.tsx                     # Halaman kurasi studio & network streaming
│   ├── person/[id]/page.tsx                    # Profil & filmografi aktor
│   ├── my-list/page.tsx                        # Sortable My List (dnd kit) + Watch Stats (Recharts) + Diary
│   ├── dmca/page.tsx                           # Halaman DMCA & Disclaimer
│   ├── watch/
│   │   ├── movie/[id]/page.tsx                 # Watch Movie (TMDB ID)
│   │   ├── tv/[id]/[season]/[episode]/page.tsx # Watch TV (TMDB ID + S/E)
│   │   └── anime/[id]/[episode]/page.tsx       # Watch Anime (AniList ID + Ep)
│   └── api/
│       ├── search/route.ts                     # Proxy pencarian gabungan TMDB + AniList (CDN cached)
│       ├── discover/route.ts                   # Proxy filter discover & pagination (Zod + rate-limit + CDN cached)
│       ├── trailer/route.ts                    # Lookup trailer YouTube (CDN cached)
│       ├── recommendations/route.ts            # Rekomendasi judul (CDN cached)
│       ├── random/route.ts                     # Surprise Me picker
│       ├── poster-proxy/route.ts               # Proxy gambar CORS-safe untuk Share Card canvas
│       ├── my-list/route.ts                    # Sync My List ke Neon Postgres (Zod)
│       └── progress/route.ts                   # Sync Continue Watching ke Neon Postgres (Zod, throttled)
├── components/
│   ├── ui/                                     # Komponen shadcn/ui (Radix + Tailwind)
│   ├── layout/
│   │   ├── Navbar.tsx                          # Sticky corners + Floating Bottom Pill Dock + ⌘K
│   │   ├── CommandSearch.tsx                   # Global Command Palette (cmdk + browser AniList fallback)
│   │   └── Footer.tsx                          # Disclaimer & DMCA
│   ├── home/
│   │   ├── HeroBanner.tsx                      # Hero sinematik + Motion + optional 1 Magic UI accent
│   │   ├── MediaCarousel.tsx                   # Rak horizontal berbasis Embla Carousel (+ varian Top 10)
│   │   ├── TrendingAnimeRow.tsx                # Rak Trending Anime dengan fallback CORS browser
│   │   └── ContinueWatchingRow.tsx             # Rak riwayat tontonan dari localStorage
│   ├── media/
│   │   ├── MediaCard.tsx                       # Kartu poster + Motion hover + Floating UI preview
│   │   ├── FilterableCatalog.tsx               # Katalog klien + sync URL via history.replaceState
│   │   ├── SortableMyList.tsx                  # Grid drag-and-reorder berbasis dnd kit
│   │   ├── WatchStatsChart.tsx                 # Grafik ringkas distribusi tontonan (Recharts)
│   │   └── FilterBar.tsx                       # Filter berbasis Radix Select/Tabs
│   └── player/
│       ├── VidRiftPlayer.tsx                   # Iframe VidRift + postMessage listener (60s sync throttle)
│       ├── EpisodeSelector.tsx                 # Radix Tabs Season + grid episode
│       └── DownloadModal.tsx                   # Radix Dialog + lazy-loaded iframe Streamrip
├── db/
│   ├── schema.ts                               # Skema Drizzle ORM (users, my_list, continue_watching)
│   └── index.ts                                # Koneksi Neon Serverless (neon-http)
├── lib/
│   ├── tmdb.ts                                 # Server-only TMDB client + memory-cache
│   ├── anilist.ts                              # Batched AniList GraphQL client + 429 retry + browser CORS support
│   ├── memory-cache.ts                         # In-memory TTL cache per Worker/isolate
│   ├── vidrift.ts                              # Builder URL VidRift & tipe postMessage
│   ├── streamrip.ts                            # Builder URL Streamrip
│   └── storage.ts                              # Helper SSR-safe localStorage (my_list + order + progress)
└── types/
    └── media.ts                                # Interface TypeScript terpusat
public/_headers                                 # Header cache edge Cloudflare Static Assets
open-next.config.ts                             # Konfigurasi OpenNext Cloudflare
wrangler.jsonc                                  # Konfigurasi Worker xarrstreams, Smart Placement & custom domain
stories/                                        # Storybook stories untuk komponen UI utama
e2e/                                            # Playwright + @axe-core/playwright test specs
```

---

## 3. Skema `localStorage`

### Key: `xarrstreams_my_list` (Array terurut untuk `dnd kit`)
```ts
export interface MyListItem {
  key: string;                      // Unik untuk dnd kit: "movie:438631", "tv:1399", "anime:16498"
  id: number;
  mediaType: "movie" | "tv" | "anime";
  title: string;
  posterPath: string | null;
  rating: number;
  year: string;
  genres?: string[];                // Dipakai oleh WatchStatsChart (Recharts)
  addedAt: number;
}
```

### Key: `xarrstreams_continue_watching`
```ts
export interface WatchProgressItem {
  key: string;                      // "movie:438631" | "tv:1399" | "anime:16498"
  id: number;
  mediaType: "movie" | "tv" | "anime";
  title: string;
  backdropPath: string | null;
  season?: number;
  episode?: number;
  currentTime: number;              // Detik terakhir dari vidrift:progress
  duration: number;
  updatedAt: number;
}
```

---

## 4. Validasi API (Zod), Rate Limiting & Dynamic SEO

### 4.1 Validasi Route Handler dengan `zod`
Pasang `npm install zod`. Setiap Route Handler wajib memvalidasi input sebelum memanggil TMDB, AniList, atau Neon:
```ts
import { z } from "zod";

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(100),
  type: z.enum(["all", "movie", "tv", "anime"]).default("all"),
  page: z.coerce.number().int().min(1).max(50).default(1),
});
```
*Tambahkan rate limiter ringan berbasis IP (misal sliding-window in-memory untuk tahap MVP atau Upstash Redis di produksi, maks ~30 req/menit per IP pada `/api/search` & `/api/discover`).*

### 4.2 Dynamic SEO & OpenGraph (`generateMetadata`)
Tambahkan `generateMetadata()` pada setiap halaman `/watch/*` agar tautan yang dibagikan ke WhatsApp, Telegram, atau Discord menampilkan preview poster/backdrop **XarrStreams**:
```ts
import type { Metadata } from "next";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const movie = await getMovieDetail(Number(id));
  if (!movie) return { title: "Not Found | XarrStreams" };

  const image = movie.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`
    : "/logo-full.jpg";

  return {
    title: `${movie.title} (${movie.release_date?.slice(0, 4)}) — Watch & Download | XarrStreams`,
    description: movie.overview?.slice(0, 160),
    openGraph: {
      title: `${movie.title} | XarrStreams`,
      description: movie.overview?.slice(0, 160),
      images: [{ url: image, width: 1280, height: 720, alt: movie.title }],
      type: "video.movie",
    },
    twitter: {
      card: "summary_large_image",
      title: `${movie.title} | XarrStreams`,
      description: movie.overview?.slice(0, 160),
      images: [image],
    },
  };
}
```

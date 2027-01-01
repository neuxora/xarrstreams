# Arsitektur XarrStreams

Arsitektur teknis XarrStreams: TanStack Start + TypeScript di Cloudflare Workers, dengan [VidRift](https://vidrift.net/docs#notes), [Streamrip](https://streamrip.fun), TMDB, dan AniList.

---

## 1. Tech Stack

| Layer | Teknologi | Peran |
| :--- | :--- | :--- |
| **Framework** | TanStack Start + TanStack Router, React 19, TypeScript, Vite | Render server, routing berbasis file, dan *server function* yang menjaga `TMDB_API_KEY` tetap di server. |
| **UI Primitives & Styling** | [shadcn/ui](https://github.com/shadcn-ui/ui) + [Radix UI](https://github.com/radix-ui/primitives) + [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) + [Lucide](https://github.com/lucide-icons/lucide) | Fondasi komponen aksesibel, responsif, dan seragam. |
| **Interaksi & Motion** | [Motion](https://github.com/motiondivision/motion), [Embla Carousel](https://github.com/davidjerleke/embla-carousel), [Floating UI](https://github.com/floating-ui/floating-ui), [cmdk](https://github.com/dip/cmdk), Sonner, [dnd kit](https://dndkit.com/), Recharts | Micro-interactions, rak swipeable, pencarian `⌘K`, toast, drag-reorder, dan statistik. |
| **Media & Download** | [VidRift](https://vidrift.net/docs#notes) + server alternatif & [Streamrip](https://streamrip.fun) | Streaming lewat iframe + `postMessage`, serta halaman unduhan multi-mirror. |
| **Metadata** | TMDB REST API v3 (server) & AniList GraphQL API (browser) | Katalog film, serial TV, anime, dan ID kanonik. |
| **Hosting & Edge** | Cloudflare Workers (`@cloudflare/vite-plugin`) | Smart Placement, cache edge 12–24 jam, Static Assets, dan R2. |
| **QA** | `node --test`, Storybook, [axe-core](https://github.com/dequelabs/axe-core), Playwright | Unit test, state komponen, audit aksesibilitas, dan E2E. |

---

## 2. Struktur Direktori

```text
tanstack/                         # Aplikasi TanStack Start: server dan rute
├── server.ts                     # Pintu masuk Worker: cadangan R2 → cache edge → render
├── start.ts                      # Middleware: header keamanan & pembuang query pelacak
├── router.tsx                    # Router, termasuk halaman loading, error, dan 404 bawaan
├── edge-cache.ts                 # Cache halaman & API dengan Cache API
├── asset-backup.ts               # Melayani berkas JS/CSS versi lain dari R2
├── tracking.ts                   # Daftar query pelacak (fbclid, utm_*, ...)
├── page.ts                       # pageHead() untuk SEO, cacheHeaders() untuk umur cache
├── catalog.tsx                   # Halaman bersama /movies dan /tv
├── styles.css                    # Font + src/styles/globals.css
├── wrangler.jsonc                # Konfigurasi Worker
├── .dev.vars.example             # Contoh kunci untuk `npm run dev`
├── routeTree.gen.ts              # Dibuat otomatis, jangan diedit
└── routes/
    ├── __root.tsx                # Kerangka HTML, Navbar, CommandSearch, Footer
    ├── index.tsx                 # Beranda
    ├── movies.tsx, tv.tsx        # Katalog
    ├── discover.tsx              # Filter multi-parameter
    ├── anime.tsx                 # Anime Hub (lihat ANIME_HUB.md)
    ├── upcoming.tsx              # Kalender rilis
    ├── my-list.tsx, profile.tsx, dmca.tsx
    ├── collection/$id.tsx        # Saga & franchise
    ├── hub/$slug.tsx             # Studio & network
    ├── person/$id.tsx            # Profil & filmografi aktor
    ├── watch/
    │   ├── movie/$id.tsx
    │   ├── tv/$id/$season/$episode.tsx
    │   └── anime/$id/$episode.tsx
    ├── robots[.]txt.ts, sitemap[.]xml.ts
    └── api/                      # Hanya mendaftarkan handler dari src/api
src/
├── api/                          # Handler API: validasi zod, rate limit, header cache
│   ├── search.ts, discover.ts, recommendations.ts, random.ts
│   ├── preview.ts, trailer.ts, poster-proxy.ts
│   ├── anime/anikoto.ts          # Sumber pemutar anime tambahan
│   └── subtitles/                # search.ts (Wyzie) dan fetch.ts (proxy berkas)
├── components/
│   ├── ui/                       # shadcn/ui + link.tsx (tautan internal)
│   ├── layout/                   # Navbar, CommandSearch, Footer, halaman error & 404
│   ├── home/, anime/, hub/, upcoming/, profile/
│   ├── media/                    # MediaCard, FilterableCatalog, MyListPage, WatchStatsChart
│   └── player/                   # WatchPageClient, VidRiftPlayer, EpisodeSelector, DownloadModal
├── lib/
│   ├── tmdb.ts                   # Klien TMDB, hanya server
│   ├── anilist.ts                # Klien AniList, hanya browser
│   ├── anilist-store.ts          # Jawaban AniList tersimpan + jeda setelah 429
│   ├── memory-cache.ts           # Cache TTL di memori per isolate
│   ├── rate-limit.ts             # Pembatas request per IP di memori
│   ├── storage.ts                # Akses localStorage yang aman saat SSR
│   ├── servers.ts, vidrift.ts, streamrip.ts, anikoto.ts, subtitles.ts
│   ├── navigation.ts             # usePathname() dan useRouter()
│   ├── client-only.tsx           # Komponen lazy yang hanya dirender di browser
│   └── i18n.ts, hubs.ts, gamification.ts, random-pick.ts, urls.ts, utils.ts
├── styles/globals.css            # Tailwind dan design tokens
└── types/media.ts                # Tipe bersama
public/                           # Ikon, manifest.json, sw.js, _headers
scripts/release.mjs               # `npm run release`
tests/                            # Unit test
e2e/                              # Playwright + axe-core
stories/, .storybook/             # Storybook
```

---

## 3. Alur Request

1. Berkas di `public/` dan `/assets/*` dilayani Static Assets tanpa menjalankan Worker.
2. Request `/assets/*` yang tidak ditemukan dicari di R2 (`asset-backup.ts`). Ini terjadi sebentar saat server Cloudflare berpindah versi.
3. Request lain masuk ke `edge-cache.ts`. Jika halaman sudah tersimpan, jawabannya langsung dikirim. Jika sudah kedaluwarsa, versi lama dikirim sambil dirender ulang di latar.
4. Jika belum ada, TanStack Start merender halaman. *Loader* rute memanggil *server function*, yang mengambil data TMDB.
5. Saat pengunjung berpindah halaman, browser hanya meminta data *server function*, bukan HTML.

Umur cache diatur per rute lewat `cacheHeaders()`; daftarnya ada di `DATABASE_AND_DEPLOY.md`.

**AniList tidak pernah dipanggil dari server**, karena AniList menolak Cloudflare Workers dengan 403. Halaman anime dikirim tanpa data, lalu browser mengambilnya lewat `fetchAniList()`.

---

## 4. Skema `localStorage`

Semua akses lewat `src/lib/storage.ts`. Dua key utama:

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

### Key lain

| Key | Isi |
| :--- | :--- |
| `xarrstreams_watched_episodes` | Episode yang sudah ditonton per judul. |
| `xarrstreams_playlists` | Playlist buatan pengguna. |
| `xarrstreams_watch_diary` | Diary dan rating pribadi. |
| `xarrstreams_taste_genres` | Genre pilihan *Taste Picker*. |
| `xarrstreams_settings` | Pengaturan (ambient glow, autoplay, bahasa, dll.). |
| `xarrstreams_preferred_servers` | Server pemutar terakhir. |
| `xarrstreams_subtitle_prefs`, `xarrstreams_subtitle_offsets` | Tampilan dan geseran waktu subtitle. |
| `xarrstreams_local_profile`, `xarrstreams_local_xp_events` | Profil, XP, dan badge. |
| `xarrstreams_anilist_pause` | Waktu jeda setelah AniList membalas 429. |

Jawaban AniList disimpan di Cache Storage `xarrstreams-anilist`, bukan `localStorage`.

---

## 5. Menambah Rute

### 5.1 API

Handler ditulis di `src/api/` dan didaftarkan di `tanstack/routes/api/`. Setiap handler wajib membatasi request per IP dan memvalidasi input sebelum memanggil layanan luar:

```ts
// src/api/contoh.ts
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const querySchema = z.object({ q: z.string().trim().min(1).max(100) });
```

```ts
// tanstack/routes/api/contoh.ts
import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/api/contoh";

export const Route = createFileRoute("/api/contoh")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});
```

Respons yang mengirim `Cache-Control` atau `Cloudflare-CDN-Cache-Control` ikut disimpan di cache edge. Tanpa header itu, respons dikirim sebagai `no-store`.

### 5.2 Halaman & SEO

Data server diambil lewat `createServerFn`, dan judul serta OpenGraph diisi lewat `head` dengan `pageHead()`:

```tsx
const getMovie = createServerFn({ method: "GET" })
  .validator(z.number())
  .handler(async ({ data: id }) => {
    const movie = await getMovieDetail(id);
    setResponseHeaders(new Headers(cacheHeaders(86400, Boolean(movie))));
    return { movie };
  });

export const Route = createFileRoute("/watch/movie/$id")({
  loader: ({ params }) => getMovie({ data: Number(params.id) }),
  head: ({ loaderData }) =>
    pageHead(`${loaderData?.movie?.title} | XarrStreams`, loaderData?.movie?.overview.slice(0, 160) ?? ""),
  component: WatchMoviePage,
});
```

Halaman tonton anime hanya mendapat judul umum di HTML server, karena datanya baru tersedia di browser.

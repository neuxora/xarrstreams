# XarrStreams

Platform penemuan, streaming, dan download film, serial TV, dan anime berbasis Next.js 15 App Router tanpa meng-host file video sendiri (*zero-media-hosting*). Situs produksi berjalan di **Cloudflare Workers** (`https://xarrstreams.neuxie.my.id`) melalui adapter OpenNext (`@opennextjs/cloudflare`) dengan database **Neon Serverless Postgres**.

## Fitur Utama

* **Beranda & Studio Hubs:** Hero spotlight otomatis, rak *Continue Watching*, *Because You Watched*, *Top 10 Today*, *Taste Picker* + *Surprise Me*, *Coming Soon*, serta halaman khusus studio/network (`/hub/[slug]`).
* **Katalog ISR + Filter Klien (`/movies`, `/tv`, `/discover`):** Halaman default di-cache via ISR 12 jam di edge, sedangkan filter genre, tahun, rating, dan urutan mengambil data dari `/api/discover` yang ter-cache di CDN Cloudflare.
* **Anime Hub (`/anime`):** Jadwal tayang (*Airing Today* dengan hitung mundur), anime musiman (*Winter/Spring/Summer/Fall*), *Top All-Time*, *Anime Movies*, dan filter studio. Query AniList digabung menjadi 2 request GraphQL beralias dengan retry backoff HTTP 429 serta fallback CORS langsung dari browser jika request dari server terkena blokir WAF Cloudflare.
* **Pemutar & Download (`/watch/movie/[id]`, `/watch/tv/[id]/[season]/[episode]`, `/watch/anime/[id]/[episode]`):** Embed [VidRift](https://vidrift.net/docs#notes) + server alternatif, sinkronisasi `postMessage` (`vidrift:resume`, `vidrift:progress`, `vidrift:episode`), mode *Theater*, *Episode Selector*, *Watch Order*, modal download [Streamrip](https://streamrip.fun), dan generator *Share Card* PNG.
* **My List, Diary, Kalender & PWA:** Grid watchlist drag-and-reorder (`dnd kit`), *Watch Diary* + rating pribadi, statistik tontonan (`Recharts`), kalender rilis (`/upcoming`), pencarian global `⌘K` (`cmdk`), serta dukungan installable PWA (`manifest.json` + `sw.js`).

## Tech Stack

* **Framework:** Next.js 15+ (App Router), React 19, TypeScript
* **UI & Interaksi:** Tailwind CSS v4, shadcn/ui (Radix UI), Lucide Icons, Motion, Embla Carousel, cmdk, Floating UI, dnd kit, Recharts, Sonner
* **Data & Database:** TMDB API v3 (server-only), AniList GraphQL API, Drizzle ORM + Neon Serverless Postgres (`neon-http`)
* **Edge & Deployment:** Cloudflare Workers (`@opennextjs/cloudflare`, `wrangler`), Smart Placement, `public/_headers`, `Cloudflare-CDN-Cache-Control`, ISR 12–24 jam
* **QA:** ESLint, TypeScript (`tsc --noEmit`), Storybook, Playwright + `@axe-core/playwright`

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env.local` (dan `.dev.vars.example` menjadi `.dev.vars` jika ingin menguji preview Wrangler):
   ```bash
   cp .env.example .env.local
   ```
2. Isi `TMDB_API_KEY` dan `DATABASE_URL` (pooled Neon Postgres `-pooler`) di `.env.local`.
3. Jalankan perintah pengembangan dan verifikasi:
   ```bash
   npm install
   npm run dev          # Server pengembangan Next.js (http://localhost:3000)
   npm run typecheck    # Pemeriksaan tipe TypeScript
   npm run lint         # ESLint
   npm run build        # Production build Next.js
   npm run cf:build     # Build bundle Cloudflare Workers (.open-next/worker.js)
   npm run cf:preview   # Preview lokal di workerd
   npm run cf:deploy    # Build dan deploy ke Cloudflare Workers
   ```

## Peta Dokumentasi

| File | Peran |
| :--- | :--- |
| `PRD.md` | Kebutuhan produk, daftar halaman, dan scope fitur. |
| `DESIGN.md` | Aturan desain dark-mode (`#09090B` + `#E11D48`), tipografi, dan komponen. |
| `UI_TOOLKIT.md` | Peta tools UI/UX & QA dan batas pemakaian. |
| `ARCHITECTURE.md` | Arsitektur Next.js App Router, struktur direktori, skema `localStorage`, dan caching. |
| `AGENTS.md` | Aturan keras AI coding agent (VidRift, TMDB server-only, Anti-AI-Slop, Cloudflare & Neon). |
| `ANIME_HUB.md` | Spesifikasi `/anime` dan query GraphQL AniList. |
| `INTEGRATIONS.md` | Integrasi VidRift, Streamrip, TMDB, dan AniList. |
| `DATABASE_AND_DEPLOY.md` | Skema Drizzle ORM, Neon Postgres, optimasi edge, dan alur deploy Cloudflare Workers. |
| `CLAUDE.md` | Pointer otomatis aturan proyek untuk AI IDE. |
| `TASKS.md` | Checklist implementasi proyek. |
| `PROMPTS.md` | Referensi prompt otomasi proyek. |

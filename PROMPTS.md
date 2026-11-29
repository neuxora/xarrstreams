# PROMPTS.md — 1-Shot Autonomous Master Prompt (XarrStreams)

Cukup **salin dan kirim 1 Master Prompt di bawah ini** ke AI coding agent Anda (Claude Code, Cursor Agent, Windsurf Cascade, dll.). Agen akan bekerja secara otonom dari inisialisasi hingga QA dan deploy tanpa perlu di-prompt berulang kali.

---

## Master Prompt (Copy-Paste Sekali)

```text
Kamu adalah Senior Full-Stack & UI/UX Engineer yang bertugas membangun proyek web **XarrStreams** secara otonom end-to-end hingga siap produksi dan bebas bug.

### LANGKAH 0 — Baca Seluruh Spesifikasi Wajib
Sebelum menulis kode apa pun, baca secara lengkap:
1. `AGENTS.md` (aturan keras & anti-bug guardrails — WAJIB dipatuhi 100%)
2. `PRD.md` & `ANIME_HUB.md`
3. `DESIGN.md` & `UI_TOOLKIT.md`
4. `ARCHITECTURE.md` & `INTEGRATIONS.md`
5. `DATABASE_AND_DEPLOY.md`
6. `TASKS.md`

### ATURAN EKSEKUSI OTONOM
- Kerjakan SELURUH item di `TASKS.md` secara berurutan dari awal sampai selesai TANPA berhenti untuk meminta izin antar-fase.
- Centang (`[x]`) setiap task di `TASKS.md` segera setelah terverifikasi selesai.
- JANGAN pernah melompati error, memakai `any`, menaruh `sandbox` di iframe VidRift, membocorkan `TMDB_API_KEY` ke client, atau menghasilkan UI *AI slop*.
- Hanya berhenti bertanya ke pengguna jika benar-benar terblokir (misal `TMDB_API_KEY` belum diisi di `.env.local` atau Composio MCP meminta konfirmasi otorisasi untuk Cloudflare / Neon).

### URUTAN KERJA & GERBANG VERIFIKASI MANDIRI (SELF-HEAL LOOP)

1. **Fondasi, Aset & Konfigurasi**
   - Inisialisasi Next.js (App Router, TypeScript, Tailwind CSS) dan pasang seluruh paket di `UI_TOOLKIT.md` (shadcn/ui, Radix, Lucide, Motion, Embla Carousel, cmdk, Sonner, Floating UI, dnd kit, Recharts, Zod, Drizzle ORM, `@neondatabase/serverless`, Playwright, `@axe-core/playwright`, Storybook).
   - Salin `starter-configs/next.config.ts`, `starter-configs/manifest.json`, `starter-configs/playwright.config.ts`, `starter-configs/e2e/smoke-a11y.spec.ts`, dan seluruh aset logo dari `assets/` ke `public/`.
   - Terapkan design tokens `#09090B` + `#E11D48` dan tipografi sesuai `DESIGN.md`.
   - *Gate 1:* Jalankan `npx tsc --noEmit`. Perbaiki jika ada error sebelum lanjut.

2. **Layer Data, API Proxy & Katalog Utama**
   - Bangun `src/lib/tmdb.ts`, `src/lib/anilist.ts` (semua query di `ANIME_HUB.md`), `src/lib/vidrift.ts`, `src/lib/streamrip.ts`, `src/lib/storage.ts`, dan `src/types/media.ts`.
   - Bangun Route Handlers `/api/search` dan `/api/discover` dengan validasi `zod` + rate limiting ringan per IP.
   - Bangun `Navbar.tsx` (menu `Home`, `Movies`, `TV`, `Anime`, `Discover`, `My List` + logo transparan **XarrStreams**), `CommandSearch.tsx` (`cmdk` `⌘K`), `Sonner` Toaster, `Footer.tsx`, dan `/dmca`.
   - Bangun halaman Beranda (`/`) dan Anime Hub (`/anime`) lengkap dengan `HeroBanner`, `ContinueWatchingRow`, `MediaCarousel` (`Embla Carousel` + varian `Top 10 Today`), Airing Today countdown, Seasonal Tabs, dan filter Studio.
   - *Gate 2:* Jalankan `npx tsc --noEmit` & `npm run lint`. Perbaiki semua error.

3. **Halaman Watch (Movie, TV, Anime), Katalog & Sortable My List**
   - Bangun `VidRiftPlayer.tsx` (TANPA `sandbox`, validasi `event.origin === "https://embed.vidrift.net"`, `vidrift:resume` sekali per load, `vidrift:progress`, `vidrift:episode` tanpa remount iframe, `vidrift:wont-play`, `fs=parent`), `EpisodeSelector.tsx` (Radix `Tabs` + pemilih rentang per 50 untuk anime panjang), `DownloadModal.tsx` (Radix `Dialog`, lazy-loaded iframe Streamrip + fallback `?download=1` VidRift & tab baru), serta *Watch Order* (`relations`) dan toggle `SUB / DUB` (`?dub=1`).
   - Implementasikan `/watch/movie/[id]`, `/watch/tv/[id]/[season]/[episode]`, `/watch/anime/[id]/[episode]` lengkap dengan `generateMetadata()` (Dynamic SEO & OpenGraph) dan `await params`.
   - Implementasikan `/movies`, `/tv`, `/discover` (`FilterBar` Radix) dan `/my-list` (`SortableMyList` dengan `<DndContext id="xarrstreams-mylist-dnd">` + `WatchStatsChart` Recharts).
   - Bungkus dengan `<MotionConfig reducedMotion="user">`, tambahkan spring `Motion` halus dan maksimal 1 aksen `Magic UI` di Hero.
   - *Gate 3:* Jalankan `npx tsc --noEmit`, `npm run lint`, dan `npm run build`. Perbaiki hingga build produksi 100% bersih.

4. **Database Neon & QA Otomatis**
   - Implementasikan `src/db/schema.ts`, `src/db/index.ts`, `drizzle.config.ts`, serta endpoint `/api/my-list` dan `/api/progress` (tervalidasi `zod`, throttled).
   - Buat Storybook stories (`default`, `loading`, `empty`, `error`) untuk komponen inti.
   - Jalankan `npx playwright test` (termasuk audit `@axe-core/playwright` dan pengecekan zero hydration error). Jika ada test atau a11y gagal, perbaiki kodenya dan jalankan ulang sampai 100% hijau.

5. **Provisioning Neon & Deploy Cloudflare Workers via Composio MCP**
   - Gunakan **Composio MCP** untuk membuat/mengambil proyek database **Neon** `XarrStreams` (pooled `DATABASE_URL`) dan jalankan `npx drizzle-kit push`.
   - Gunakan **Composio MCP** untuk **Cloudflare Workers**, buat Worker `xarrstreams` dengan `@opennextjs/cloudflare` (`wrangler.jsonc`, `open-next.config.ts`, `public/_headers`), hubungkan repo GitHub (`npm run cf:build` + `npx wrangler deploy`), pasang secrets (`TMDB_API_KEY`, `DATABASE_URL`) dan custom domain `https://xarrstreams.neuxie.my.id`, lalu verifikasi URL produksi berjalan tanpa error.

### LAPORAN AKHIR
Setelah semuanya lulus, berikan ringkasan singkat berisi: status seluruh checklist `TASKS.md`, hasil `build` & `playwright test`, serta URL live **XarrStreams** di Cloudflare Workers (`https://xarrstreams.neuxie.my.id`).
```

# TASKS.md — Roadmap Vibe Coding (Concept → Launch)

Kerjakan 2–3 task per sesi prompt agar kode tetap bersih, terukur, dan tervalidasi.

---

## Tahap 1 — Concept & Prototype (Opsional / Cepat)
- [x] **Task 1.1:** (Opsional) Gunakan [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) atau Penpot untuk mengunci variasi palet & wireframe final jika ingin memodifikasi warna aksen `#E11D48` di `DESIGN.md`.

---

## Tahap 2 — Assemble (Foundation, Primitives & Core Features)
- [x] **Task 2.1: Setup TanStack Start + shadcn/ui + Tailwind + Lucide**
  - Inisialisasi TanStack Start (Vite, TypeScript), Tailwind CSS, `shadcn/ui` (`button`, `dialog`, `sheet`, `tabs`, `select`, `badge`, `skeleton`, `command`, `sonner`, `tooltip`), dan `lucide-react`.
  - Konfigurasi `vite.config.mts` dan `tanstack/wrangler.jsonc`, serta design tokens di `src/styles/globals.css`.

- [x] **Task 2.2: Layer API & URL Builders**
  - Implementasikan `src/lib/tmdb.ts` (server-only + cache memori), `src/lib/anilist.ts`, `src/lib/vidrift.ts`, `src/lib/streamrip.ts`, `src/lib/storage.ts`, dan `src/types/media.ts`.
  - Buat handler API `/api/search` dan `/api/discover`.

- [x] **Task 2.3: Navbar, Command Palette (`cmdk`), & Sonner Toaster**
  - Bangun `Navbar.tsx`, `CommandSearch.tsx` (`⌘K` / `Ctrl+K` dengan debounce 350 ms), `Footer.tsx`, halaman `/dmca`, dan pasang `<Toaster />` dari Sonner di `Providers.tsx`.

- [x] **Task 2.4: Beranda (`/`) dengan Embla Carousel & Floating UI**
  - Bangun `HeroBanner.tsx`, `MediaCard.tsx` (dengan tooltip/preview `Floating UI`), `MediaCarousel.tsx` (`embla-carousel-react` + varian bernomor `Top 10 Today`), dan `ContinueWatchingRow.tsx`.

- [x] **Task 2.5: Halaman Watch + VidRift + Streamrip Modal**
  - Bangun `VidRiftPlayer.tsx` (tanpa `sandbox`, full `postMessage` listener), `EpisodeSelector.tsx` (Radix `Tabs`), dan `DownloadModal.tsx` (Radix `Dialog` dengan lazy-loaded iframe Streamrip + tombol *"Buka di Tab Baru"*).
  - Buat halaman `/watch/movie/$id`, `/watch/tv/$id/$season/$episode`, dan `/watch/anime/$id/$episode`.

- [x] **Task 2.5b: Anime Hub (`/anime`) & Fitur Khusus Anime (`ANIME_HUB.md`)**
  - Tambahkan menu `Anime` di Navbar dan bangun halaman `/anime` (Hero Anime, Airing Today + countdown, Seasonal Tabs, Top All-Time, Anime Movies, filter Studio).
  - Tambahkan toggle `SUB / DUB` (`?dub=1`), pemilih rentang episode per 50 (`1–50`, `51–100`) + lompat episode, tab *Watch Order* (`relations`), fallback download (`&download=1` VidRift), serta tracking `anilist: { id, mal, episode }` di `/watch/anime/$id/$episode`.

- [x] **Task 2.6: Halaman Katalog (`/movies`, `/tv`, `/discover`) & `My List` (`dnd kit` + `Recharts`)**
  - Bangun `FilterBar.tsx` (Radix `Select` / `Tabs`) dan halaman katalog.
  - Bangun `SortableMyList.tsx` (`dnd kit` drag-and-reorder tersimpan ke `localStorage`) dan `WatchStatsChart.tsx` (`Recharts`).

---

## Tahap 3 — Animate (Springs & Micro-Interactions)
- [x] **Task 3.1: Motion & Selective Magic UI**
  - Bungkus aplikasi dengan `<MotionConfig reducedMotion="user">`.
  - Tambahkan transisi spring `Motion` pada `MediaCard` hover, perpindahan tab `layoutId` di `EpisodeSelector`, dan kemunculan modal.
  - Tambahkan maksimal 1 aksen `Magic UI` (`BorderBeam` halus) pada CTA utama Hero atau kartu `#1` Top 10.

---

## Tahap 4 — Validate & Launch (Storybook, axe-core, Playwright)
- [x] **Task 4.1: Storybook Component States**
  - Inisialisasi Storybook dan buat stories (`default`, `loading`, `empty`, `error`) untuk `MediaCard`, `HeroBanner`, `MediaCarousel`, `CommandSearch`, dan `DownloadModal`.

- [x] **Task 4.2: Playwright E2E + axe-core Accessibility Audit**
  - Tambahkan test suite di `e2e/` menggunakan `@playwright/test` dan `@axe-core/playwright` untuk menguji:
    1. Render Beranda & swipe/navigasi Embla Carousel.
    2. Pencarian `Cmd+K` (`cmdk`).
    3. Halaman Watch (`/watch/movie/438631`) memuat iframe VidRift tanpa `sandbox` dan membuka Download Modal Streamrip.
    4. Tambah & reorder item di `/my-list`.
    5. Zero violation *critical*/*serious* dari `axe-core`.

- [x] **Task 4.3: Production Build & Deploy**
  - Jalankan `npm run lint`, `npx tsc --noEmit`, `npm run test:unit`, `npm run build`, dan `npx playwright test`. Tayangkan dengan `npm run release`. Live di Cloudflare Workers (`https://xarrstreams.neuxie.my.id`).

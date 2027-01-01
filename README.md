# XarrStreams

Situs penemuan, streaming, dan download film, serial TV, dan anime. XarrStreams tidak meng-host file video (*zero-media-hosting*), tidak punya login, dan tidak memakai database: data penonton tersimpan di browser masing-masing.

Dibangun dengan TanStack Start dan berjalan di Cloudflare Workers: **https://xarrstreams.neuxie.my.id**

## Fitur

* **Beranda & hub studio:** hero spotlight, *Continue Watching*, *Because You Watched*, *Top 10 Today*, *Taste Picker* + *Surprise Me*, *Coming Soon*, dan halaman studio/network (`/hub/{slug}`).
* **Katalog (`/movies`, `/tv`, `/discover`):** halaman awal dirender di server lalu disimpan di cache edge. Filter genre, tahun, rating, dan urutan mengambil data dari `/api/discover`.
* **Anime Hub (`/anime`):** jadwal tayang dengan hitung mundur, anime musiman, *Top All-Time*, *Anime Movies*, dan filter studio. Semua data AniList diambil langsung oleh browser.
* **Pemutar & download (`/watch/...`):** embed [VidRift](https://vidrift.net/docs#notes) + server alternatif, lanjut dari posisi terakhir, pemilih episode, *Watch Order*, subtitle eksternal, modal download [Streamrip](https://streamrip.fun), dan *Share Card* PNG.
* **My List & profil:** watchlist drag-and-reorder, playlist, *Watch Diary*, statistik, XP dan badge, serta ekspor/impor cadangan JSON.
* **Lainnya:** kalender rilis (`/upcoming`), pencarian global `⌘K` / `Ctrl+K`, dan PWA yang bisa dipasang.

## Tech Stack

| Bagian | Teknologi |
| :--- | :--- |
| Framework | TanStack Start + TanStack Router, React 19, TypeScript, Vite |
| UI | Tailwind CSS v4, shadcn/ui (Radix UI), Lucide, Motion, Embla Carousel, cmdk, Floating UI, dnd kit, Recharts, Sonner |
| Data | TMDB API v3 (hanya server), AniList GraphQL (hanya browser), `localStorage` |
| Hosting | Cloudflare Workers, Cache API, dan R2 untuk cadangan berkas JS/CSS |
| QA | ESLint, `tsc`, `node --test`, Storybook, Playwright + axe-core |

## Menjalankan Secara Lokal

1. Pasang dependensi:
   ```bash
   npm install
   ```
2. Salin contoh konfigurasi, lalu isi `TMDB_API_KEY` di salinannya:
   ```bash
   cp tanstack/.dev.vars.example tanstack/.dev.vars
   ```
3. Jalankan situs di http://localhost:3000:
   ```bash
   npm run dev
   ```

## Perintah

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Server pengembangan di runtime Workers lokal. |
| `npm run build` | Build produksi ke `dist/`. |
| `npm run typecheck` | Pemeriksaan tipe TypeScript. |
| `npm run lint` | ESLint. |
| `npm run test:unit` | Unit test di `tests/`. |
| `npm run test:e2e` | Playwright di `e2e/`. |
| `npm run storybook` | Storybook di http://localhost:6006. |
| `npm run release` | Menayangkan versi terbaru ke situs live. |

## Deploy

Push ke `main` hanya **mengunggah** versi baru ke Cloudflare. Setelah build selesai, jalankan `npm run release` untuk menayangkannya. Penjelasan lengkap ada di [DATABASE_AND_DEPLOY.md](DATABASE_AND_DEPLOY.md).

## Peta Dokumentasi

| File | Isi |
| :--- | :--- |
| [AGENTS.md](AGENTS.md) | Aturan keras untuk AI coding agent. |
| [PRD.md](PRD.md) | Kebutuhan produk dan daftar halaman. |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Struktur direktori, alur request, cache, dan skema `localStorage`. |
| [DATABASE_AND_DEPLOY.md](DATABASE_AND_DEPLOY.md) | Penyimpanan data, konfigurasi Cloudflare, dan alur rilis. |
| [INTEGRATIONS.md](INTEGRATIONS.md) | VidRift, Streamrip, TMDB, AniList, dan subtitle. |
| [ANIME_HUB.md](ANIME_HUB.md) | Spesifikasi `/anime` dan query AniList. |
| [DESIGN.md](DESIGN.md) | Warna, tipografi, dan spesifikasi komponen. |
| [UI_TOOLKIT.md](UI_TOOLKIT.md) | Tools UI/UX & QA beserta batas pemakaiannya. |
| [TASKS.md](TASKS.md) | Checklist implementasi. |
| [PROMPTS.md](PROMPTS.md) | Prompt untuk membangun ulang proyek dari nol. |
| [CLAUDE.md](CLAUDE.md) | Penunjuk aturan proyek untuk Claude Code. |

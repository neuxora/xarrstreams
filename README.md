# Vibe Coding Kit v2 (Anti-AI-Slop Edition) — XarrStreams

Paket dokumentasi lengkap untuk membangun website streaming & download film, serial TV, dan anime bergaya [7Movies](https://7movies.ws) tanpa meng-host file video sendiri (*zero-media-hosting*), dilengkapi stack UI/UX & QA modern (17 tools) agar tampilan terasa seperti produk OTT sungguhan — **bukan AI slop**.

## Sumber Media & Data
* **Referensi Katalog & Layout:** [7Movies](https://7movies.ws)
* **Video Player:** [VidRift Embed](https://vidrift.net/docs#notes)
* **Download Aggregator:** [Streamrip](https://streamrip.fun)
* **Metadata:** TMDB API v3 (Movie/TV) & AniList GraphQL API (Anime)

## Alur Kerja 6 Tahap
`Concept → Prototype → Assemble → Animate → Validate → Launch`

| File | Peran dalam Kit |
| :--- | :--- |
| `PRD.md` | Kebutuhan produk, daftar halaman, fitur interaktif (`Cmd+K`, sortable My List, statistik tontonan), dan scope. |
| `DESIGN.md` | Aturan **Anti-AI-Slop**, palet warna sinematik, tipografi, spring physics, dan spesifikasi komponen. |
| `UI_TOOLKIT.md` | Peta lengkap 17 tools UI/UX & QA (peran tiap tool, perintah install, dan batas pemakaian agar tidak norak). |
| `ARCHITECTURE.md` | Arsitektur Next.js App Router, struktur folder (termasuk `stories/` & `e2e/`), skema `localStorage`, dan caching. |
| `AGENTS.md` | Guardrail ketat untuk AI coding agent (aturan VidRift, Streamrip, Anti-AI-Slop, aksesibilitas, dan testing). |
| `ANIME_HUB.md` | Spesifikasi khusus halaman `/anime`: jadwal tayang, seasonal, filter studio, toggle SUB/DUB, Watch Order, dan query GraphQL AniList. |
| `INTEGRATIONS.md` | Kode siap copy-paste untuk URL/parameter VidRift, `postMessage`, embed Streamrip, TMDB, dan AniList. |
| `CLAUDE.md` | Pointer otomatis agar aturan `AGENTS.md` langsung terbaca di Claude Code & AI IDE lain. |
| `PROMPTS.md` | 1-Shot Autonomous Master Prompt: cukup copy-paste sekali agar agent membangun, menguji, dan men-deploy XarrStreams secara otomatis. |
| `starter-configs/` | Starter config siap pakai: `next.config.ts`, `manifest.json`, `playwright.config.ts`, dan `e2e/smoke-a11y.spec.ts`. |
| `TASKS.md` | Checklist implementasi bertahap dari Concept sampai Playwright + axe-core Launch audit. |
| `assets/` | Logo resmi **XarrStreams** (Opsi 3): `logo-full.jpg`, `icon-512.png`, `icon-512-transparent.png`, `icon-192.png`, `icon-192-transparent.png`, `favicon-32.png`, `favicon-32-transparent.png`, `favicon.ico` (salin ke folder `public/`). |
| `.env.example` | Template variabel lingkungan (`TMDB_API_KEY`, konfigurasi brand). |

## Cara Mulai Vibe Coding
1. Ekstrak folder ini ke root proyek baru Anda.
2. Salin `.env.example` menjadi `.env.local` lalu isi `TMDB_API_KEY`.
3. Buka di AI coding IDE/agent pilihan Anda (Claude Code, Cursor, Windsurf, dll.).
4. Jalankan prompt awal:
   > *"Baca `AGENTS.md`, `PRD.md`, `DESIGN.md`, `UI_TOOLKIT.md`, `ARCHITECTURE.md`, dan `INTEGRATIONS.md`. Lalu kerjakan `TASKS.md` secara bertahap mulai dari Tahap 1 & 2 (Assemble Foundation)."*

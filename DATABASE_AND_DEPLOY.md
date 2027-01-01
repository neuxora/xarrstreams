# Data & Deployment Guide: Cloudflare Workers (via Composio MCP)

Panduan penyimpanan data penonton dan deploy XarrStreams ke **Cloudflare Workers** (`https://xarrstreams.neuxie.my.id`) menggunakan **`@opennextjs/cloudflare`**, **Wrangler**, dan **Composio MCP**.

---

## 1. Catatan Infrastruktur & Akun (Composio MCP)

* **Hosting Produksi:** Cloudflare Workers (`xarrstreams`) dengan custom domain **`https://xarrstreams.neuxie.my.id`** melalui `@opennextjs/cloudflare` (`open-next.config.ts` & `wrangler.jsonc`).
* **Integrasi Agent:** Provisioning Worker, DNS/custom domain, build trigger GitHub, dan secret management dikelola agent melalui **Composio MCP** (`cloudflare`).
* **Konfigurasi Wrangler:** `wrangler.jsonc` mengaktifkan `nodejs_compat`, `global_fetch_strictly_public`, Smart Placement (`placement.mode: "smart"`), dan `compatibility_date: "2026-01-01"`.

---

## 2. Penyimpanan Data

Situs tidak memiliki login, akun, atau database. `My List`, `Continue Watching`, diary, playlist, profil, XP, dan badge disimpan di `localStorage` browser (`src/lib/storage.ts`), tanpa request ke server.

---

## 3. Optimasi Free Tier (Cloudflare Workers)

1. **Progres Hanya di Browser:** Event `vidrift:progress` disimpan ke `localStorage` dan tidak pernah dikirim ke server.
2. **Smart Placement:** `placement: { mode: "smart" }` di `wrangler.jsonc` menempatkan Worker lebih dekat ke backend yang dipanggilnya (TMDB dan AniList).
3. **ISR 12–24 Jam & Client Filter:** Halaman `/`, `/anime`, `/upcoming`, `/movies`, `/tv`, dan `/discover` di-cache 12 jam (`revalidate = 43200`), sedangkan `/watch/movie/[id]`, `/person/[id]`, `/collection/[id]`, dan `/hub/[slug]` di-cache 12–24 jam tanpa membaca `searchParams` di server.
4. **CDN Cache & Static Assets Headers:** Seluruh API baca publik (`/api/discover`, `/api/search`, `/api/trailer`, `/api/recommendations`, `/api/random`, `/api/poster-proxy`) menyertakan `Cache-Control` dan `Cloudflare-CDN-Cache-Control`, sementara `public/_headers` memberi cache `immutable` 1 tahun untuk `/_next/static/*`.
5. **Matikan Link Prefetch & Batasi Bot:** `<Link prefetch={false}>` diterapkan di tautan navigasi/katalog agar tidak memicu burst invocation, dan `robots.ts` memblokir crawler pada `/api/`, `/watch/`, `/person/`, `/collection/`, `/my-list`, serta scraper AI.
6. **Fallback AniList CORS di Browser:** Karena `graphql.anilist.co` dapat menolak request server-side dari IP Cloudflare Workers/CI, komponen Anime melakukan fetch CORS langsung di browser hanya ketika data SSR kosong.

---

## 4. Alur Deploy (Cloudflare Workers via Composio MCP)

1. **Konfigurasi & Deploy Cloudflare Workers (`xarrstreams`):**
   * Pastikan `open-next.config.ts`, `wrangler.jsonc`, dan `public/_headers` tersedia di branch `main`.
   * Sebelum deploy pertama, aktifkan R2 dan buat bucket cache ISR: `npx wrangler r2 bucket create xarrstreams-opennext-cache`. Tanpa bucket ini deploy gagal.
   * Pasang lifecycle rule 30 hari pada bucket tersebut, karena tiap build menyimpan cache di prefix baru.
   * Hubungkan repositori GitHub ke Workers Builds dengan Build command `npx vite build` dan Deploy command `npx wrangler versions upload -c dist/server/wrangler.json`. Push ke `main` hanya mengunggah versi baru, belum menayangkannya.
   * Setelah build selesai, jalankan `npm run release` dari komputer lokal. Perintah ini mengambil semua berkas baru sampai masuk cache, menyalinnya ke R2 (`xarrstreams-opennext-cache`, cadangan untuk server yang belum pindah versi), lalu menayangkan versinya. Tanpa langkah ini pengunjung pertama setelah deploy bisa menunggu 20 detik atau lebih.
   * Isi `TMDB_API_KEY` juga di **Build variables** Workers Builds, karena halaman katalog dan hub dirender saat build.
   * Simpan secret terenkripsi di Cloudflare Worker (`Settings -> Variables and Secrets` atau via Composio MCP):
     * `TMDB_API_KEY` (wajib, server-only tanpa prefix `NEXT_PUBLIC_`)
   * Variabel publik di `wrangler.jsonc`: `NEXT_PUBLIC_SITE_NAME`, `NEXT_PUBLIC_SITE_URL=https://xarrstreams.neuxie.my.id`, `NEXT_PUBLIC_BRAND_COLOR`, `NEXT_PUBLIC_DEFAULT_SUB`.
   * Custom domain `xarrstreams.neuxie.my.id` diarahkan langsung ke Worker `xarrstreams` via Cloudflare Workers Custom Domains.

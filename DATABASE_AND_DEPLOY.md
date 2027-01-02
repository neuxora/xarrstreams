# Data & Deploy: Cloudflare Workers

Cara XarrStreams menyimpan data penonton, berjalan di **Cloudflare Workers** (`https://xarrstreams.neuxie.my.id`), dan dirilis.

---

## 1. Penyimpanan Data

Situs tidak memiliki login, akun, atau database. `My List`, `Continue Watching`, diary, playlist, profil, XP, dan badge disimpan di `localStorage` browser (`src/lib/storage.ts`), tanpa request ke server.

Pengecualiannya room nobar: Durable Object menyimpan judul, status pemutaran, dan hash token host selama room dipakai. Nama peserta hanya menempel di koneksinya, dan chat tidak disimpan.

---

## 2. Infrastruktur

* **Worker live:** `xarrstreams`, dengan custom domain `xarrstreams.neuxie.my.id`.
* **Konfigurasi:** `tanstack/wrangler.jsonc`. Build Vite menyalinnya ke `dist/server/wrangler.json`.
* **R2 `xarrstreams-opennext-cache`:** salinan berkas JS/CSS tiap rilis, dan hasil terjemahan subtitle (`subtitle-id/`, `subtitle-quota/`), dengan lifecycle rule hapus setelah 30 hari. **Jangan hapus bucket ini.** Namanya saja yang lama.
* **Durable Object `DOQueueHandler`:** room nobar, satu objek per room (`tanstack/nobar-room.ts`). Namanya sisa versi lama. Mengganti atau menghapusnya butuh migrasi, yang tidak bisa dijalankan lewat `wrangler versions upload`, jadi nama itu dipertahankan. Data room dihapus 10 menit setelah kosong.
* **Secret Worker** (`Settings -> Variables and Secrets`):
  * `TMDB_API_KEY`: wajib.
  * `WYZIE_API_KEY`: opsional, untuk subtitle dari Wyzie.
  * `NINE_ROUTER_API_KEY` dan `SUBTITLE_AI_MODEL`: opsional, untuk membuat sub Indonesia dengan AI. Model adalah nama model atau combo di 9Router.

Semua kunci hanya dibaca di server. Nama situs, alamat, dan warna brand ditulis langsung di kode, jadi tidak perlu variabel publik.

---

## 3. Hemat Kuota Free Tier

Paket gratis membatasi 100.000 request Worker per hari dan CPU yang singkat per request.

1. **Progres hanya di browser:** event `vidrift:progress` tidak pernah dikirim ke server.
2. **Cache edge (`tanstack/edge-cache.ts`):** halaman dan API baca disimpan dengan Cache API.
   * 12 jam: beranda, katalog, `/anime`, `/upcoming`, halaman tonton TV dan anime.
   * 24 jam: halaman tonton film, `/person`, `/collection`, `/hub`, `/my-list`, `/profile`, `/dmca`.
   * 5 menit: halaman yang data TMDB-nya tidak lengkap, supaya cepat pulih.
   * Header `X-Edge-Cache` berisi `MISS`, `HIT`, atau `STALE`.
   * ID versi Worker ikut menjadi kunci, jadi setiap rilis memulai cache baru.
3. **Berkas statis tidak memanggil Worker:** JS, CSS, dan gambar dilayani Static Assets. `public/_headers` memberi cache 1 tahun untuk `/assets/*`, dan `public/_redirects` mengalihkan nama ikon bawaan browser. Hasil `/api/discover` disimpan 1 jam di browser.
4. **Tanpa prefetch:** `defaultPreload: false` di `tanstack/router.tsx`. Kalau diaktifkan, setiap tautan yang terlihat memicu request.
5. **Batasi bot:** `/robots.txt` melarang crawler di `/api/`, `/watch/`, `/person/`, `/collection/`, `/my-list`, dan memblokir scraper AI.
6. **Query pelacak dibuang:** `?fbclid=...` dan sejenisnya dialihkan ke alamat bersih (`tanstack/tracking.ts`) supaya tidak membuat entri cache baru.
7. **Smart Placement:** Worker ditempatkan dekat TMDB.
8. **Nobar lewat WebSocket:** satu request Worker per koneksi, tanpa polling atau heartbeat. Host hanya mengirim saat ada perubahan. Link memakai `#room=`, yang tidak dikirim ke server, jadi cache halaman tetap sama.

---

## 4. Alur Rilis

### 4.1 Push ke `main`

Workers Builds terhubung ke repo GitHub dengan setelan:

* Build command: `npx vite build`
* Deploy command: `npx wrangler versions upload -c dist/server/wrangler.json`

Push **hanya mengunggah** versi baru. Situs live belum berubah.

### 4.2 `npm run release`

Jalankan dari komputer lokal setelah build selesai. Perintah ini:

1. memasang versi baru untuk 0% pengunjung,
2. mengambil semua berkas barunya sampai masuk cache,
3. menyalin berkas itu ke R2,
4. menayangkan versinya untuk semua pengunjung.

Tanpa langkah 2, pengunjung pertama setelah deploy bisa menunggu 20 detik atau lebih. Tanpa langkah 3, sebagian pengunjung bisa mendapat halaman galat, karena server Cloudflare tidak berpindah versi bersamaan.

Perintah ini memakai login Wrangler dengan profil bernama `xarrstreams`.

### 4.3 Kembali ke versi sebelumnya

```bash
npx wrangler rollback --config tanstack/wrangler.jsonc --profile xarrstreams
```

Versi terakhir yang dirilis sebelum perubahan bisa dilihat dengan `npx wrangler deployments list` dan opsi yang sama.

### 4.4 Catatan

* Jangan menjalankan `wrangler deploy` dengan `dist/server/wrangler.json`: itu langsung mengganti situs live tanpa langkah pengaman di atas.
* Cache API hanya bekerja di custom domain, tidak di `workers.dev`.
* Provisioning Worker, DNS, dan secret juga bisa dikelola agent lewat **Composio MCP** (`cloudflare`).

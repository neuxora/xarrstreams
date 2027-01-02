# Sub Indonesia dengan AI

**Status:** disetujui 2 Januari 2027.

**Tujuan:** banyak film dan serial tidak punya sub Indonesia. Penonton bisa membuatnya dari sub bahasa lain yang sudah ada, biasanya Inggris.

**Cakupan:** film, serial TV, dan anime. Episode anime dicocokkan ke IMDb lewat `api.ani.zip`.

## Pendekatan

- **Dipilih: terjemahkan saat diminta, simpan di R2.** Timing mengikuti file asli dan kuota gratis hanya terpakai sekali per file.
- Terjemahkan judul populer lebih dulu: ditunda, menghabiskan kuota untuk judul yang belum tentu ditonton.
- Speech-to-text atau membaca sub dari player: tidak bisa, videonya ada di iframe beda domain.

## Cara kerja

1. Sub Indonesia buatan manusia tetap didahulukan. Tombol AI muncul kalau yang ada hanya sub Inggris, atau saat sub bahasa lain maupun file sendiri sedang dipakai.
2. Browser memecah dialog per 50 baris dan mengirimnya berurutan ke `POST /api/subtitles/translate`, mulai dari posisi menonton. Bagian yang selesai langsung tampil.
3. Worker (`tanstack/subtitle-translate.ts`) memanggil 9Router (`/v1/chat/completions`). Timestamp tidak pernah dikirim. Cadangan antar provider diatur di 9Router.
4. Kunci cache adalah hash dari judul dan teksnya, jadi isi cache tidak bisa dipalsukan. Bucket menghapus isinya setelah 30 hari.
5. Batas: 120 permintaan per menit per IP dan 1000 bagian baru per hari untuk seluruh situs.
6. Posisi VidRift ditanyakan tiap detik selama subtitle dipakai, dan overlay menghitung waktu di antara laporan.

7. Subtitle dan bagian yang selesai disimpan di browser, lalu dilanjutkan otomatis setelah reload.

## Batasan yang diterima

- Waktu subtitle mengikuti rilis asalnya. Kalau videonya dari rilis lain, penonton memilih rilis lain atau menggeser waktunya.
- Dua penonton yang memulai bagian yang sama bersamaan bisa memakai kuota dua kali.
- Sub bawaan player harus dimatikan manual kalau tampil dobel.

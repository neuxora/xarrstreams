# Desain Fitur Nobar

Status: menunggu persetujuan. Tanggal: 2027-01-02.

## 1. Tujuan

Beberapa orang menonton judul yang sama secara bersamaan dari perangkat masing-masing, dengan pemakaian kuota Cloudflare sekecil mungkin.

**Yang harus tercapai**

- Play, pause, seek, dan ganti episode dari host diikuti semua peserta.
- Selisih posisi antarpeserta normalnya di bawah 3 detik.
- Satu room memakai satu request Worker per koneksi. Tidak ada polling atau heartbeat.
- Peserta bergabung lewat link, tanpa akun.

**Di luar versi pertama:** voice/video chat, daftar room publik, memindahkan peran host, ganti judul dalam room, riwayat chat, dan chat di atas video saat fullscreen.

**Dianggap gagal bila** pengguna biasa ikut terbebani: halaman tonton tanpa nobar tidak boleh membuka WebSocket atau menambah request.

## 2. Pendekatan

| Pendekatan | Kelebihan | Kekurangan |
|---|---|---|
| Polling tiap 3 detik | Paling sederhana | ±12.000 request untuk 5 orang selama 2 jam |
| **Durable Object + WebSocket (dipilih)** | ±5 request Worker untuk room yang sama, perubahan langsung terkirim | Perlu kode server dan uji rilis |
| WebRTC P2P | Hampir tanpa request Worker | Rawan gagal di jaringan seluler, IP peserta terlihat, butuh signaling |

Angka di atas tidak termasuk membuka halaman dan menyambung ulang.

## 3. Pengalaman pengguna

1. Di halaman tonton, pengguna menekan **Nobar**, mengisi nama, lalu menjadi host.
2. Link tersalin: `/watch/movie/123#room=K7P2QX9M`.
3. Teman membuka link, mengisi nama, lalu menekan **Gabung**.
4. Player otomatis memakai server host (VidRift, BingeAPI, Megaplay, atau Vidtube) dan menuju posisi host.
5. Bila VidRift meminta klik, muncul petunjuk **"Klik video sekali untuk mulai sinkron"**.

```
+------------------------------+---------------------+
|                              | Nobar    4/10       |
|                              | [Salin link] [Keluar]|
|            VIDEO             |---------------------|
|                              | Raka (host), Dina...|
|                              |---------------------|
|                              | Dina: wkwk          |
|                              | Bimo: bagian ini!   |
|------------------------------|---------------------|
| Tersinkron dengan host       | [emoji]  [Pesan...] |
+------------------------------+---------------------+
```

Di layar kecil, panel berada di bawah video. Tampilan mengikuti `DESIGN.md`.

| Keadaan | Perilaku |
|---|---|
| Peserta menekan pause sendiri | Hanya dia yang berhenti. Tombol **Ikuti host** muncul untuk sinkron lagi. |
| Host terputus | Video tetap berjalan, panel menulis "Host terputus". Host bisa kembali dari browser yang sama. |
| Koneksi peserta putus | Video tetap berjalan dan browser menyambung ulang dengan jeda yang makin panjang dan acak. |
| Room penuh, tidak ada, atau sudah berakhir | Pesan yang jelas, dan pengguna tetap bisa menonton sendiri. |

## 4. Arsitektur

```
Browser host ----\
Browser peserta --+-- WebSocket --> Worker /api/nobar/:room --> Durable Object
Browser peserta -/                                              (satu per room)
```

### Link memakai `#room=`, bukan `?room=`

Bagian setelah `#` tidak dikirim ke server. Link nobar karena itu memakai entri cache edge yang sama dengan halaman biasa, dan kode room tidak masuk log request halaman. `VidRiftPlayer` mengganti URL saat episode berubah, jadi bagian `#room=` harus dipertahankan di sana.

### Worker (`tanstack/server.ts`)

`/api/nobar/:room` ditangani sebelum `backupAsset` dan `withEdgeCache`. Worker memeriksa header `Upgrade`, `Origin`, format kode room, dan rate limit per IP (`CF-Connecting-IP`), lalu meneruskan koneksi ke Durable Object.

### Durable Object

- Memakai WebSocket Hibernation API, jadi data penting tidak boleh hanya disimpan di memori.
- Penyimpanan: judul, hash token host, dan status playback terakhir.
- Nama dan peran peserta disimpan sebagai attachment di WebSocket masing-masing.
- Chat dan reaksi hanya diteruskan, tidak disimpan.
- Saat room kosong, alarm 10 menit dipasang. Bila masih kosong saat alarm berbunyi, semua data dihapus.

### Browser

- `src/lib/nobar.ts`: tipe pesan, skema zod, dan perhitungan posisi. Fungsi murni yang dipakai browser dan server.
- `src/components/player/NobarPanel.tsx`: koneksi, peserta, dan chat. Dimuat hanya saat nobar dipakai.
- `VidRiftPlayer.tsx`: mengirim status player ke luar dan menerima perintah play, pause, dan seek.

## 5. Protokol

Semua pesan berupa JSON dan divalidasi zod di server.

| Arah | Pesan | Isi |
|---|---|---|
| Browser ke server | `join` | nama, token host (opsional), judul saat membuat room |
| Host ke server | `state` | season, episode, `playing`, `position`, `server` |
| Browser ke server | `chat`, `react` | teks, atau emoji dari daftar tetap |
| Server ke browser | `welcome` | peran, peserta, status terakhir, `serverNow` |
| Server ke browser | `state`, `members`, `chat`, `react`, `error` | perubahan terkait |

**Posisi.** Server menyimpan `position` dan `updatedAt` memakai jam server, lalu menyertakan `serverNow` pada setiap status. Browser menghitung:

```
target = position + (playing ? (serverNow - updatedAt) + waktu sejak pesan diterima : 0)
```

Jam perangkat yang salah karena itu tidak memengaruhi hasil.

**Kapan host mengirim `state`:** saat play, pause, atau ganti episode, dan saat posisi aslinya berbeda lebih dari 3 detik dari target. Aturan terakhir menangkap seek dan buffering. Pengiriman dibatasi paling cepat sekali per detik, dengan status terakhir selalu terkirim.

**Kapan peserta menyesuaikan:** saat menerima `state`, dan saat `vidrift:progress` (tiap 5 detik, hanya di browser) menunjukkan selisih lebih dari 3 detik. Setelah seek ada jeda 10 detik sebelum koreksi berikutnya supaya buffering tidak memicu seek berulang.

**Perintah VidRift:** `vidrift:play`, `vidrift:pause`, `vidrift:resume` untuk seek, dan `vidrift:get-state` untuk memantau status. `vidrift:command-error` dengan alasan `click-required` memunculkan petunjuk klik.

## 6. Keamanan dan batas

- Kode room: 8 karakter acak dari `crypto.getRandomValues`, tanpa huruf yang mirip.
- Token host: acak, disimpan di `localStorage` host, tidak pernah ada di link. Server hanya menyimpan hash-nya dan menolak `state` dari selain host.
- Maksimal 10 peserta, nama 24 karakter, chat 300 karakter, pesan 2 KB.
- Maksimal 10 pesan per 5 detik per koneksi. Pelanggar diputus.
- Nama dan chat ditampilkan sebagai teks biasa, tanpa HTML.
- Origin `postMessage` tetap diperiksa, dan iframe VidRift tetap tanpa `sandbox`.

## 7. Perkiraan kuota

Satu room, 5 orang, 2 jam, 30 aksi host, 200 chat:

- Worker: 5 request.
- Durable Object: 5 koneksi + (5 join + 230 pesan) / 20 = sekitar 17 request.

Kuota gratis Worker 100.000 request per hari dipakai bersama seluruh situs. Menyambung ulang menambah satu request Worker dan satu request Durable Object.

## 8. Yang harus dibuktikan dulu

Dua uji kecil ini dikerjakan sebelum fitur lengkap. Kodenya sekali pakai.

1. **Kontrol VidRift.** Di dua browser, play, pause, dan seek harus bekerja lewat `postMessage`, dengan selisih di bawah 3 detik setelah buffering selesai. Catat kapan klik di dalam player dibutuhkan dan apakah `vidrift:state` terkirim saat seek. Bila gagal, desain ini ditinjau ulang.
2. **Rilis Durable Object.** Di Worker uji, isi kelas `DOQueueHandler` yang sudah ada dengan logika room lalu rilis lewat `wrangler versions upload`. Kelas itu sudah terdaftar, jadi seharusnya tidak butuh migrasi. Bila gagal, kelas baru dibuat lewat satu kali `wrangler deploy` terencana, yang melewati pengaman `npm run release` dan butuh persetujuan terpisah.

**Hasil uji 1 (2027-01-02): lulus.** Play, pause, dan seek maju/mundur bekerja di dua iframe, dengan selisih 0,12 detik. `click-required` tidak muncul di browser uji. Dua hal mengubah rincian desain:

- Setelah seek mundur, `vidrift:progress` berhenti terkirim walau video berjalan. Posisi karena itu dibaca dengan mengirim `vidrift:get-state` tiap 2 detik selama nobar. Pesan ini hanya antar-iframe, tanpa request jaringan.
- `vidrift:state` tidak terkirim saat seek. Seek host terdeteksi pada pembacaan berikutnya, paling lambat 2 detik kemudian. `vidrift:paused` dan `vidrift:unpaused` terkirim seketika.

**Uji 2** dikerjakan setelah kode lulus tes lokal, karena hasilnya hanya memengaruhi cara rilis.

Memakai ulang kelas lama membuat namanya kurang cocok. Komentar di `server.ts`, `wrangler.jsonc`, dan `DATABASE_AND_DEPLOY.md` harus diperbarui supaya kelas itu tidak dikira sisa yang boleh dihapus. Setelah rollback ke versi lama, nobar mati tetapi halaman lain tetap berjalan.

## 9. Pengujian

- `tests/nobar.test.mjs`: perhitungan posisi, ambang koreksi, validasi pesan, dan penolakan `state` dari selain host. Ditambahkan ke `test:unit`.
- Uji dua browser di Worker uji: bergabung, play, pause, seek, ganti episode, putus-sambung, host kembali, room penuh, dan room berakhir.
- Pastikan halaman tonton tanpa `#room=` tidak membuka WebSocket, dan link nobar tetap mendapat `X-Edge-Cache: HIT`.

## 10. Keputusan penulis yang bisa dikoreksi

- Video tetap berjalan saat host terputus.
- Peserta boleh pause sendiri tanpa memengaruhi orang lain.
- Room dihapus setelah kosong 10 menit.
- Ambang sinkron 3 detik.
- Link memakai `#room=`, menggantikan `?room=` dari usulan awal.

# Product Requirements Document (PRD): XarrStreams — Film, Serial TV, dan Anime

**Versi:** 2.0 (Anti-AI-Slop UI/UX Edition)  
**Tanggal:** 29 November 2026  
**Referensi Utama:** [7Movies](https://7movies.ws), [VidRift](https://vidrift.net/docs#notes), [Streamrip](https://streamrip.fun)

---

## 1. Ringkasan Produk

Platform ini adalah aplikasi web streaming dan unduhan film, serial TV, dan anime bergaya OTT modern dengan standar kualitas antarmuka tinggi. Sistem berjalan tanpa meng-host media (*zero-media-hosting*): metadata dari TMDB & AniList, pemutar video dari [VidRift](https://vidrift.net/docs#notes), dan fitur download dari [Streamrip](https://streamrip.fun).

---

## 2. Kebutuhan Fungsional per Halaman

### 2.1 Navigasi Global & Command Search (`Cmd+K` / `Ctrl+K`)
* **Logo dan Dock:** Logo **XarrStreams** di tengah atas. Dock kaca di bawah berisi `Home`, `Movies`, `TV`, `Anime`, `Discover`, `My List`, pencarian (`⌘K`), serta profil dan pengaturan.
* **Command Palette (`cmdk`):** Pencarian instan bergaya aplikasi desktop yang dapat dibuka lewat `Cmd+K` / `Ctrl+K` atau klik ikon search. Mendukung navigasi keyboard penuh (`↑`, `↓`, `Enter`, `Esc`), pengelompokan hasil (`Movies`, `TV Shows`, `Anime`, `Quick Actions`), dan *debounce* 350 ms.

### 2.2 Halaman Beranda (`/`)
Mengadopsi struktur kurasi [7Movies](https://7movies.ws):
* **Hero Banner:** 1 judul unggulan layar lebar dengan backdrop gelap, rating (`★`), tahun, tipe, negara, sinopsis ringkas, tombol **Play**, **More info**, dan **+ My List**.
* **Continue Watching (Kondisional):** Muncul jika ada riwayat di `localStorage`, lengkap dengan progress bar durasi dan posisi episode terakhir.
* **Top 10 Today:** Galeri swipeable ([Embla Carousel](https://github.com/davidjerleke/embla-carousel)) bernomor besar (`01`–`10`) dengan badge status (`New episode`, `New release`, `New series`).
* **Rak Kurasi Horizontal (`Embla Carousel`):** `Trending now`, `New seasons`, `Drama TV`, `Sci-Fi & fantasy TV`, `Comedy TV`, `Action movies`, `Adventure movies`, `Thriller movies`, `Animation TV`, `Netflix`, dan `Prime Video`.
* **Hover Preview / Tooltip (`Floating UI`):** Saat desktop user mengarahkan kursor ke kartu media atau tombol aksi, tampilkan tooltip/popover ringkas yang cerdas menghindari tepi layar.

### 2.3 Halaman Katalog (`/movies`, `/tv`, `/discover`)
* Dinding poster responsif dengan filter aksesibel berbasis [Radix UI](https://github.com/radix-ui/primitives) / [shadcn/ui](https://github.com/shadcn-ui/ui) (`Select`, `Tabs`, `Slider`/rating, tahun rilis, genre, urutan).

### 2.4 Halaman Detail & Pemutar (`/watch/*`)
* **Rute:** `/watch/movie/{id}`, `/watch/tv/{id}/{season}/{episode}`, `/watch/anime/{id}/{episode}`.
* **Video Player ([VidRift](https://vidrift.net/docs#notes)):** Iframe 16:9 responsif dengan sinkronisasi `postMessage` (`vidrift:progress`, `vidrift:resume`, `vidrift:episode`, `vidrift:wont-play`, `vidrift:fullscreen`).
* **Download Dialog / Drawer ([Streamrip](https://streamrip.fun)):** Menggunakan `Dialog` aksesibel dari Radix UI/shadcn (lazy-loaded iframe Streamrip saat tombol **Download** diklik + tombol fallback *"Buka di Tab Baru"*).
* **Notifikasi Interaktif (`Sonner`):** Toast halus saat pengguna menambah/menghapus dari `My List`, menyalin tautan `Share`, atau saat sumber video gagal dimuat.

### 2.5 Halaman `My List` (`/my-list`)
* **Drag & Reorder (`dnd kit`):** Pengguna dapat menyeret dan mengurutkan ulang prioritas tontonan di `My List` (mendukung mouse, sentuhan, dan keyboard), tersimpan otomatis ke `localStorage`.
* **Ringkasan & Statistik Tontonan (`Recharts`):** Panel ringkas (collapsible/tab terpisah) menampilkan distribusi genre atau rasio Movie vs TV vs Anime yang telah disimpan/ditonton dari riwayat lokal.

---

## 3. Standar Kualitas & Validasi (QA)
* **Storybook:** Setiap komponen inti (`MediaCard`, `HeroBanner`, `MediaCarousel`, `DownloadModal`, `CommandSearch`) terdokumentasi dengan state `default`, `loading`, `empty`, dan `error`.
* **axe-core:** Audit aksesibilitas otomatis (0 pelanggaran *critical* / *serious* pada kontras warna, label ARIA, dan fokus keyboard).
* **Playwright:** Pengujian lintas browser (Chromium, WebKit/mobile viewport) untuk alur Home → Search `Cmd+K` → Watch → Buka Modal Download → Reorder My List.

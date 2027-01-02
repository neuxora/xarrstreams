# Technical Integrations Reference

Referensi teknis untuk [VidRift](https://vidrift.net/docs#notes), [Streamrip](https://streamrip.fun), TMDB API v3, AniList GraphQL API, dan subtitle.

---

## 1. VidRift Video Player ([Dokumentasi Resmi](https://vidrift.net/docs#notes))

* **Origin:** `https://embed.vidrift.net` (tanpa API key, tanpa signup, tanpa domain allowlist).

### 1.1 URL Builder (`src/lib/vidrift.ts`)
```ts
export const VIDRIFT_ORIGIN = "https://embed.vidrift.net";

export interface VidRiftOptions {
  title?: string;
  brand?: string;        // maks 28 karakter (default: "XarrStreams")
  brandLogo?: string;    // URL https (PNG/SVG transparan)
  brandColor?: string;   // 6-digit hex, misal "E11D48"
  watermark?: boolean;
  sub?: string;          // ISO 639-1, misal "id"
  fsParent?: boolean;    // true => fs=parent
  exit?: boolean;        // true => exit=1
  dub?: boolean;         // Khusus AniList => dub=1
}

export function buildVidRiftUrl(
  params:
    | { mediaType: "movie"; id: number }
    | { mediaType: "tv"; id: number; season: number; episode: number }
    | { mediaType: "anime"; id: number; episode: number },
  opts: VidRiftOptions = {}
): string {
  const path =
    params.mediaType === "movie"
      ? `/embed/movie/${params.id}`
      : params.mediaType === "tv"
      ? `/embed/tv/${params.id}/${params.season}/${params.episode}`
      : `/embed/anilist/${params.id}/${params.episode}`;

  const query = new URLSearchParams();
  if (opts.title) query.set("title", opts.title);
  if (opts.brand) query.set("brand", opts.brand.slice(0, 28));
  if (opts.brandLogo) query.set("brandLogo", opts.brandLogo);
  if (opts.brandColor) query.set("brandColor", opts.brandColor.replace("#", ""));
  if (opts.watermark) query.set("watermark", "1");
  if (opts.sub) query.set("sub", opts.sub);
  if (opts.fsParent) query.set("fs", "parent");
  if (opts.exit) query.set("exit", "1");
  if (opts.dub && params.mediaType === "anime") query.set("dub", "1");

  const qs = query.toString();
  return `${VIDRIFT_ORIGIN}${path}${qs ? `?${qs}` : ""}`;
}
```

### 1.2 Iframe & `postMessage`
```tsx
{/* TANPA atribut sandbox */}
<div ref={containerRef} className="relative w-full aspect-video bg-black rounded-xl overflow-hidden">
  <iframe
    ref={iframeRef}
    src={embedUrl}
    className="absolute inset-0 w-full h-full border-0"
    allowFullScreen
    allow="autoplay; fullscreen"
    referrerPolicy="strict-origin-when-cross-origin"
  />
</div>
```

```ts
// Listener (Player -> Parent)
window.addEventListener("message", (event) => {
  if (event.origin !== "https://embed.vidrift.net") return;
  const data = event.data;
  if (!data || typeof data !== "object") return;

  switch (data.type) {
    case "vidrift:progress":
      saveContinueWatching(data); // tiap 5 detik: currentTime, duration, tmdbId, season, episode, anilist
      break;
    case "vidrift:episode":
      window.history.replaceState(null, "", `/watch/tv/${data.tmdbId}/${data.season}/${data.episode}`);
      break;
    case "vidrift:ended":
      markAsWatched(data);
      break;
    case "vidrift:wont-play":
      setPlayerError(data.reason || "Sumber video sedang tidak tersedia.");
      break;
    case "vidrift:fullscreen":
      if (data.on) containerRef.current?.requestFullscreen();
      else if (document.fullscreenElement) document.exitFullscreen();
      break;
  }
});

// Command (Parent -> Player)
iframeRef.current?.contentWindow?.postMessage(
  { type: "vidrift:resume", currentTime: lastSavedTime },
  "https://embed.vidrift.net"
);
```

---

### 1.3 Kontrol player untuk nobar

Dipakai hanya saat room nobar aktif (`sync` di `VidRiftPlayer.tsx`). Host memilih server dan peserta mengikutinya, karena potongan video berbeda antar server. Perintah VidRift dikirim ke `https://embed.vidrift.net`:

| Perintah | Kegunaan |
|---|---|
| `vidrift:play`, `vidrift:pause` | Menyamakan status putar |
| `vidrift:resume` dengan `currentTime` | Pindah posisi, maju atau mundur |
| `vidrift:get-state` | Meminta `vidrift:state` tiap 2 detik |
| `vidrift:nextup-info` dengan `next: null` | Menyembunyikan kartu episode berikutnya dari peserta |

- `vidrift:progress` berhenti dikirim setelah seek mundur, jadi posisi nobar dibaca dari `vidrift:state`.
- `vidrift:command-error` dengan `reason: "click-required"` berarti penonton harus mengeklik video sekali.

Server lain ditangani `src/lib/player-link.ts` (diuji di player asli, 2 Januari 2027):

| Server | Perintah | Status |
| --- | --- | --- |
| BingeAPI | `{ source: "bingeapi_player_command", command: "play" / "pause" / "seek", value }` | `{ source: "bingeapi_player", event, info }` |
| Megaplay, Vidtube | `{ cmd: "PLAY_TOGGLE" / "SEEK" / "GET_TIME", value }` | String JSON dengan `event: "time"` atau `"CURRENT_TIME"` |
| Vidly, 1337embed | Tidak ada | Hanya melaporkan posisi, jadi tidak bisa dipakai nobar |

- Megaplay dan Vidtube tidak mengirim event pause. Status putar dibaca dari gerak waktunya, dan pause oleh peserta tidak menghentikan mode ikuti host karena tidak bisa dibedakan dari buffering.
- Lanjut Tonton di server selain VidRift dibaca lewat `createProgressReader`. Vidly dan 1337embed melanjutkan lewat parameter URL, sedangkan BingeAPI, Megaplay, dan Vidtube lewat perintah seek setelah laporan posisi pertama.

## 2. Streamrip Download Aggregator ([streamrip.fun](https://streamrip.fun))

* **Autentikasi:** Tanpa API key.

```ts
// src/lib/streamrip.ts
export const STREAMRIP_BASE = "https://streamrip.fun";

export function buildStreamripUrl(
  params:
    | { mediaType: "movie"; id: number }
    | { mediaType: "tv"; id: number; season: number; episode: number }
    | { mediaType: "anime"; id: number; episode: number }
): string {
  if (params.mediaType === "movie") return `${STREAMRIP_BASE}/movie/${params.id}`;
  if (params.mediaType === "tv") return `${STREAMRIP_BASE}/tv/${params.id}/${params.season}/${params.episode}`;
  return `${STREAMRIP_BASE}/anime/${params.id}/${params.episode}`;
}
```

---

## 3. TMDB API v3 & AniList GraphQL API
* **TMDB Base:** `https://api.themoviedb.org/3` (`?api_key=` atau `Authorization: Bearer ...` di server).
* **TMDB Images:** `https://image.tmdb.org/t/p/w500{poster_path}` & `https://image.tmdb.org/t/p/original{backdrop_path}`.
* **AniList GraphQL:** `POST https://graphql.anilist.co` (publik tanpa API key, hanya dari browser; lihat `ANIME_HUB.md`).

### 3.1 Referensi ID Genre TMDB (untuk Rak Beranda & `/discover`)

Untuk daftar penuh terbaru, selalu sediakan fallback fetch ke `GET /genre/movie/list` dan `GET /genre/tv/list` (cache 24 jam). ID inti yang dipakai di rak beranda:

| Nama Rak / Kategori | Tipe | TMDB Genre ID |
| :--- | :--- | :--- |
| Action movies | Movie | `28` |
| Adventure movies | Movie | `12` |
| Animation | Movie / TV | `16` |
| Comedy | Movie / TV | `35` |
| Crime | Movie / TV | `80` |
| Drama | Movie / TV | `18` |
| Fantasy movies | Movie | `14` |
| Mystery | Movie / TV | `9648` |
| Sci-Fi movies | Movie | `878` |
| Thriller movies | Movie | `53` |
| Action & adventure TV | TV | `10759` |
| Sci-Fi & fantasy TV | TV | `10765` |

### 3.2 Watch Providers & Penanganan Error API
* **Watch Providers (region `US` atau `ID`):** `with_watch_providers=8` (Netflix), `with_watch_providers=9|119` (Amazon Prime Video).
* **Batas Waktu & Cache:** Fetch TMDB di server memakai timeout 8 detik dan `src/lib/memory-cache.ts`. Jika API gagal, kembalikan data kosong + state fallback UI (jangan crash halaman SSR), dan panggil `cacheHeaders(umur, false)` supaya halaman itu hanya disimpan 5 menit.
* **Fallback Streamrip 404:** Beberapa judul (terutama anime tertentu) bisa menampilkan `Couldn't load downloads` di Streamrip; pastikan header modal selalu menyediakan link langsung *"Buka di Tab Baru"* (`target="_blank" rel="noopener noreferrer"`).

---

## 4. Subtitle Eksternal (`src/lib/subtitles.ts`)

* **Wyzie:** dipanggil server di `/api/subtitles/search` dengan `WYZIE_API_KEY` sebagai parameter `key`. Tanpa kunci, sumber ini dilewati.
* **OpenSubtitles:** dipanggil langsung oleh browser, karena batas request-nya dihitung per IP dan IP Worker dipakai bersama banyak situs (429).
* **Anime:** ID AniList dan nomor episodenya dicocokkan dulu ke IMDb lewat `api.ani.zip` (`src/lib/ani-zip.ts`), karena AniList memisah tiap musim. Nomor musim di OpenSubtitles bisa bergeser satu, jadi `fetchAnimeTracks()` memilih musim yang nama rilisnya memuat nama arc, lalu judul episode.
* **Berkas subtitle:** diambil lewat `/api/subtitles/fetch`, lalu ditampilkan `SubtitleOverlay.tsx`.
* Hasil kedua sumber digabung dan diurutkan `rankSubtitleTracks()`: bahasa pilihan dulu, lalu Wyzie. Jika salah satu gagal, hasil sumber lain tetap tampil.
* **Sub Indonesia dengan AI:** browser mengirim 50 dialog per permintaan ke `POST /api/subtitles/translate` (`tanstack/subtitle-translate.ts`), yang memanggil 9Router dan menyimpan hasilnya di R2. Sebelum itu browser mengirim semua dialog satu kali (`film`) dan menerima bagian yang sudah jadi. Setelah semua bagian ada, server menyatukannya menjadi satu file `film-*`, jadi film yang sudah pernah diterjemahkan cukup satu request. Batasnya 1000 bagian baru per hari untuk seluruh situs. Pilih model tanpa mode berpikir: model berpikir butuh hampir satu menit per 100 dialog.
* **Tahan reload:** subtitle terakhir tiap judul dan bagian terjemahan yang selesai disimpan di Cache Storage (`src/lib/subtitle-store.ts`, maksimal 40 judul). Setelah halaman dimuat ulang, subtitle tampil lagi dan terjemahan yang terputus dilanjutkan sendiri.
* **Memilih rilis:** sebelum menerjemahkan, hingga 8 berkas Inggris diunduh dan `pickByTiming()` memilih yang waktunya paling sama dengan berkas lain, supaya rilis yang meleset tidak terpakai.
* **Waktu overlay:** selama subtitle dipakai, posisi VidRift ditanyakan tiap detik lewat `vidrift:get-state`, karena `vidrift:progress` hanya datang tiap 5 detik. Vidly melapor tiap 10 detik dan 1337embed tiap 5 detik, jadi waktu di antaranya dihitung sendiri (`reportGapSec()`).
* **Sub bawaan VidRift:** dimatikan lewat `vidrift:set` selama overlay dipakai, lalu dikembalikan. Player lain tidak punya perintah ini, jadi penonton mematikannya sendiri.

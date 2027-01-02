# ANIME_HUB.md — Spesifikasi Fitur Khusus Anime (XarrStreams)

Dokumen ini melengkapi `PRD.md`, `DESIGN.md`, dan `INTEGRATIONS.md` untuk menghadirkan pengalaman **Anime Hub** kelas OTT di **XarrStreams**, memanfaatkan **AniList GraphQL API** (`https://graphql.anilist.co`, gratis tanpa API key), [VidRift](https://vidrift.net/docs#notes), dan [Streamrip](https://streamrip.fun).

---

## 1. Halaman Khusus `/anime` (Menu Navigasi Baru)

Tambahkan menu **`Anime`** di `Dock.tsx` sejajar dengan `Home`, `Movies`, `TV`, `Discover`, dan `My List`.

### Struktur Seksi `/anime`
1. **Jadwal Mingguan (`WeekSchedule`):** Membuka halaman. Tujuh hari mulai hari ini dalam zona waktu perangkat; hari terpilih melebar dengan judul terpopulernya di depan. Detail tampilan ada di `DESIGN.md` §4.8.
2. **Trending Anime:** Rak geser. Saat AniList tidak menjawab, halaman memakai hero dan anime populer dari TMDB.
3. **Seasonal Anime (Musim Aktif):** Tab Radix (`WINTER`, `SPRING`, `SUMMER`, `FALL`) + pilih tahun.
4. **Top All-Time & Anime Movies:** Rak terpisah untuk anime rating tertinggi sepanjang masa dan film anime (`format: MOVIE`).
5. **Eksplorasi Berdasarkan Studio:** Chip filter cepat untuk studio populer (`MAPPA`, `ufotable`, `Wit Studio`, `Madhouse`, `Bones`, `Kyoto Animation`, `A-1 Pictures`, `CloverWorks`).

---

## 2. Fitur Khusus di Watch Page Anime (`/watch/anime/$id/$episode`)

1. **Toggle `SUB / DUB` Instan:**
   - Tempatkan segmented toggle (`SUB` | `DUB`) di Action Bar tepat di bawah player.
   - Mode `SUB` memuat `https://embed.vidrift.net/embed/anilist/{anilist_id}/{episode}?sub=id&brand=XarrStreams&brandColor=E11D48`.
   - Mode `DUB` menambahkan `&dub=1` sesuai [dokumentasi VidRift](https://vidrift.net/docs#notes).
   - Khusus anime berformat `MOVIE`, path VidRift tidak wajib menyertakan nomor episode (`/embed/anilist/{anilist_id}`).
2. **Pemilih Rentang Episode (Untuk Anime Panjang):**
   - Jika total episode `> 50` (misal *One Piece*, *Naruto*, *Bleach*), kelompokkan tombol episode per blok 50 (`1–50`, `51–100`, `101–150`, dst.) memakai Radix `Select` / `Tabs`.
   - Sediakan input ringkas *"Lompat ke Ep..."* dan tandai episode yang sudah selesai ditonton (dari `localStorage`) dengan badge centang halus.
3. **Navigasi Urutan Nonton (*Watch Order / Relations*):**
   - Tampilkan seksi *"Season & Urutan Nonton"* di bawah daftar episode menggunakan field `relations` dari AniList, difilter ke `relationType` (`PREQUEL`, `SEQUEL`, `SIDE_STORY`, `PARENT`, `ALTERNATIVE`).
   - Tandai entri yang sedang ditonton saat ini agar pengguna mudah lanjut ke *Season/Cour* berikutnya setelah tamat.
4. **Fallback Cerdas Download Anime:**
   - Default tombol **Download** membuka modal `DownloadModal.tsx` dengan `https://streamrip.fun/anime/{anilist_id}/{episode}`.
   - Karena beberapa judul anime bisa mengembalikan status `Couldn't load downloads` (`404`) di [Streamrip](https://streamrip.fun), sediakan 2 tombol fallback di header/footer modal:
     1. **Aktifkan Download di Player:** Menambahkan parameter `&download=1` ke URL iframe [VidRift](https://vidrift.net/docs#notes) agar tombol download bawaan muncul di bilah atas player.
     2. **Cari di Streamrip (Tab Baru):** Membuka `https://streamrip.fun` di tab baru (`target="_blank" rel="noopener noreferrer"`).
5. **Continue Watching Akurat per *Cour* + MAL ID:**
   - Saat menerima event `vidrift:progress` untuk judul anime, [VidRift](https://vidrift.net/docs#notes) menyertakan objek `anilist: { id, mal, episode }`.
   - Simpan `mediaKey = "anime:" + data.anilist.id`, `episode = data.anilist.episode`, dan (opsional) `malId = data.anilist.mal` agar riwayat tontonan tetap akurat lintas *cour* dan siap untuk integrasi ekspor daftar tontonan MyAnimeList / AniList di masa depan.

---

## 3. Query GraphQL AniList Siap Pakai (`src/lib/anilist.ts`)

Endpoint: `POST https://graphql.anilist.co` (Header `Content-Type: application/json`).

Semua query dikirim **dari browser** lewat `fetchAniList()`, karena AniList menolak Cloudflare Workers (403). Batas AniList adalah 30 request per menit per IP. Jawaban disimpan di browser (`src/lib/anilist-store.ts`) dan dipakai lagi saat AniList gagal; setelah 429, permintaan berhenti sampai batasnya pulih. Kalau data awal `/anime` tetap gagal dan tidak ada jawaban tersimpan, halaman menampilkan anime populer dari TMDB lewat satu panggilan `/api/discover` (dibuka di halaman nonton TV, tanpa SUB/DUB).

### 3.1 Trending & Seasonal Anime
```graphql
query GetSeasonalAnime($season: MediaSeason, $seasonYear: Int, $page: Int = 1, $perPage: Int = 20) {
  Page(page: $page, perPage: $perPage) {
    media(type: ANIME, season: $season, seasonYear: $seasonYear, sort: POPULARITY_DESC, isAdult: false) {
      id
      idMal
      title { romaji english }
      format
      episodes
      averageScore
      seasonYear
      coverImage { large extraLarge }
      bannerImage
      genres
      nextAiringEpisode { airingAt timeUntilAiring episode }
      studios(isMain: true) { nodes { id name } }
    }
  }
}
```

### 3.2 Jadwal Mingguan
Empat halaman (`p1`–`p4`, masing-masing 50 episode) diminta dalam **satu** permintaan lewat `getWeekSchedule()`. Rentangnya tengah malam lokal hari ini sampai tujuh hari kemudian.
```graphql
query GetWeekSchedule($start: Int!, $end: Int!) {
  p1: Page(page: 1, perPage: 50) {
    airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) {
      episode
      airingAt
      media {
        id
        idMal
        title { romaji english }
        coverImage { large extraLarge }
        bannerImage
        averageScore
        popularity
        isAdult
      }
    }
  }
  # p2, p3, p4 sama dengan page: 2, 3, 4
}
```
*(Filter setelah diterima: buang item dengan `media.isAdult === true`.)*

### 3.3 Detail Anime + Watch Order (`relations`) + Rekomendasi
```graphql
query GetAnimeDetail($id: Int!) {
  Media(id: $id, type: ANIME) {
    id
    idMal
    title { romaji english native }
    description(asHtml: false)
    format
    status
    episodes
    duration
    season
    seasonYear
    averageScore
    genres
    coverImage { extraLarge large }
    bannerImage
    nextAiringEpisode { airingAt timeUntilAiring episode }
    studios(isMain: true) { nodes { id name } }
    relations {
      edges {
        relationType(version: 2)
        node {
          id
          type
          format
          title { romaji english }
          coverImage { large }
          episodes
          seasonYear
        }
      }
    }
    recommendations(perPage: 12, sort: RATING_DESC) {
      nodes {
        mediaRecommendation {
          id
          title { romaji english }
          coverImage { large }
          averageScore
          seasonYear
        }
      }
    }
  }
}
```
*(Filter `relations.edges` setelah diterima: hanya ambil `node.type === "ANIME"` dan `relationType` di `["PREQUEL", "SEQUEL", "SIDE_STORY", "PARENT", "ALTERNATIVE"]`.)*

import type { AppLocale } from "@/types/media";

export interface Messages {
  nav: {
    home: string;
    movies: string;
    tv: string;
    anime: string;
    discover: string;
    myList: string;
    search: string;
    installApp: string;
    openSearchLabel: string;
    more: string;
    settings: string;
    profileMenu: string;
  };
  settings: {
    title: string;
    description: string;
    languageLabel: string;
    languageIndonesian: string;
    languageEnglish: string;
    ambientGlowTitle: string;
    ambientGlowDesc: string;
    autoplayTitle: string;
    autoplayDesc: string;
    defaultSubLabel: string;
    backupTitle: string;
    backupDesc: string;
    installTitle: string;
    installDesc: string;
    installButton: string;
    adFreeTitle: string;
    adFreeDescPrefix: string;
    adFreeDescSuffix: string;
    preferencesUpdated: string;
  };
  footer: {
    disclaimer: string;
    movies: string;
    tvShows: string;
    animeHub: string;
    myList: string;
    dmca: string;
  };
  search: {
    placeholder: string;
    searching: string;
    noResultsPrefix: string;
    quickActions: string;
    surpriseMe: string;
    browseMovies: string;
    browseTv: string;
    exploreAnime: string;
    openMyList: string;
    moviesGroup: string;
    tvGroup: string;
    animeGroup: string;
    pickedToastPrefix: string;
    randomError: string;
  };
  home: {
    play: string;
    trailer: string;
    moreInfo: string;
    fallbackHeroTitle: string;
    fallbackHeroDesc: string;
    exploreAnimeHub: string;
    watchFeatured: string;
    fallbackOverview: string;
    continueWatching: string;
    clearAll: string;
    confirmClear: string;
    resume: string;
    minsLeftSuffix: string;
    movieLabel: string;
    episodeLabel: string;
    becauseYouWatchedPrefix: string;
    tastePrompt: string;
    tasteSubtitle: string;
    surpriseMe: string;
    tasteShelfPrefix: string;
    studiosNetworks: string;
    browseAll: string;
    comingSoon: string;
    viewCalendar: string;
    carouselErrorPrefix: string;
    carouselErrorSuffix: string;
    carouselEmpty: string;
    shelfTitles: Record<string, string>;
  };
  anime: {
    scheduleTitle: string;
    scheduleLoading: string;
    scheduleFailed: string;
    today: string;
    noSchedule: string;
    aired: string;
    showAllDay: string;
    save: string;
    saved: string;
    seasonalTitle: string;
    allFormats: string;
    tvSeries: string;
    movies: string;
    ona: string;
    mostPopular: string;
    highestRated: string;
    trending: string;
    winter: string;
    spring: string;
    summer: string;
    fall: string;
    loadMore: string;
    loading: string;
    noSeasonal: string;
    busy: string;
    backupNotice: string;
    backupTitle: string;
    tryAgain: string;
    exploreByStudio: string;
    studiosCountSuffix: string;
    moreStudios: string;
    showLess: string;
    noStudioTitles: string;
  };
  catalog: {
    discoverTitle: string;
    releaseCalendar: string;
    moviesTab: string;
    tvTab: string;
    allGenres: string;
    allYears: string;
    allCountries: string;
    anyRating: string;
    rating6: string;
    rating7: string;
    rating8: string;
    mostPopular: string;
    highestRated: string;
    newestReleases: string;
    emptyMessage: string;
    searchPlaceholder: string;
    reelLabel: string;
    seeAll: string;
    resultsFor: string;
    clearSearch: string;
    slotType: string;
    slotGenre: string;
    slotCountry: string;
    slotSort: string;
    slotYear: string;
    slotRating: string;
    wordMovie: string;
    wordTv: string;
    wordAnyGenre: string;
    wordAnyCountry: string;
    wordPopular: string;
    wordTopRated: string;
    wordNewest: string;
    wordThisSeason: string;
    animeThisSeason: string;
    wallEmpty: string;
    wallFailed: string;
  };
  nobar: {
    askTitle: string;
    invitedTitle: string;
    joinHint: string;
    endedTitle: string;
    fullTitle: string;
    movedTitle: string;
    lostTitle: string;
    alone: string;
    dismiss: string;
    invite: string;
    chatTab: string;
    offline: string;
    start: string;
    intro: string;
    invited: string;
    yourName: string;
    create: string;
    join: string;
    leave: string;
    close: string;
    copyLink: string;
    members: string;
    host: string;
    you: string;
    chat: string;
    chatEmpty: string;
    message: string;
    send: string;
    react: string;
    slowDown: string;
    connecting: string;
    reconnecting: string;
    hosting: string;
    synced: string;
    notFollowing: string;
    follow: string;
    clickVideo: string;
    hostGone: string;
    serverFollowsHost: string;
    serverUnsupported: string;
    notFound: string;
    full: string;
    replaced: string;
    tooFast: string;
    error: string;
  };
  watch: {
    tabStory: string;
    tabCast: string;
    tabSaga: string;
    tabOrder: string;
    tabReviews: string;
    tabNotes: string;
    tabSimilar: string;
    kindMovie: string;
    kindSeries: string;
    copyLink: string;
    shortcuts: string;
    fullscreen: string;
    fullscreenTip: string;
    popupShieldEnabled: string;
    popupShieldDisabled: string;
    fullSaga: string;
    upNext: string;
    playNow: string;
    cancel: string;
    nowWatching: string;
    prevEp: string;
    nextEp: string;
    theater: string;
    popupShield: string;
    popupShieldOn: string;
    popupShieldOff: string;
    popupShieldAlternate: string;
    popupShieldTip: string;
    seasonLabel: string;
    episodeLabel: string;
    download: string;
    trailer: string;
    inMyList: string;
    addToMyList: string;
    playlist: string;
    shareCard: string;
    fallbackSynopsis: string;
    watchOrder: string;
    moreLikeThis: string;
    linkCopied: string;
    linkCopyFailed: string;
    tryNextServer: string;
    shareTimestamp: string;
    timestampCopied: string;
    shortcutsHint: string;
    personalRatingTitle: string;
    personalRatingPlaceholder: string;
    personalRatingSave: string;
    personalRatingUpdate: string;
    personalRatingClear: string;
    personalRatingError: string;
    communityReviewsTitle: string;
    reviewSingular: string;
    reviewPlural: string;
    readFullReview: string;
    hideFullReview: string;
    revealSpoilerReview: string;
    reviewSource: string;
    miniPlayerClose: string;
  };
  preview: {
    playNow: string;
    download: string;
    trailer: string;
    studioLabel: string;
    fallbackSynopsis: string;
  };
  myList: {
    title: string;
    subtitle: string;
    tabQueue: string;
    tabAiring: string;
    tabPlaylists: string;
    tabDiary: string;
    tabHistory: string;
    tabStats: string;
    emptyTitle: string;
    emptyDesc: string;
    exploreCatalog: string;
    browseAnime: string;
    watch: string;
    orderSaved: string;
  };
  airingTracker: {
    emptyTitle: string;
    emptyDesc: string;
    browseAnime: string;
    loading: string;
    error: string;
    airingNow: string;
    caughtUp: string;
    episodesBehind: string;
    watchEp: string;
    nextEpIn: string;
    completedOrUpcoming: string;
  };
  stats: {
    totalWatchTime: string;
    savedTitles: string;
    completedEpisodes: string;
    avgRating: string;
    collectionSplit: string;
    topGenres: string;
    savedLabel: string;
    watchedLabel: string;
    emptySplit: string;
    emptyGenres: string;
    movies: string;
    tvShows: string;
    anime: string;
  };
  profile: {
    profileTitle: string;
    localNoticeTitle: string;
    localNoticeDesc: string;
    levelLabel: string;
    streakLabel: string;
    dailyCapLabel: string;
    nextTierLabel: string;
    maxTierReached: string;
    equippedTitle: string;
    noTitleEquipped: string;
    downloadRankCard: string;
    editProfileTitle: string;
    nameLabel: string;
    bioLabel: string;
    saveProfile: string;
    profileSaved: string;
    badgesTitle: string;
    badgesSubtitle: string;
    badgeEquipped: string;
    badgeUnequipped: string;
    badgeLocked: string;
    xpLogTitle: string;
    xpLogEmpty: string;
    tabOverview: string;
    tabBadges: string;
    tabSettings: string;
    filterAll: string;
    filterUnlocked: string;
    filterLocked: string;
    xpRemaining: string;
    unlockedCountLabel: string;
    bordersTitle: string;
    bordersSubtitle: string;
    previewingBorder: string;
    cancelPreview: string;
    borderEquipped: string;
    borderCleared: string;
    borderLockedPreview: string;
  };
  shareCard: {
    title: string;
    description: string;
    formatAria: string;
    story: string;
    landscape: string;
    downloadPng: string;
    downloaded: string;
    exportFailed: string;
    featuredStream: string;
    myRating: string;
  };
  hub: {
    backToDiscover: string;
    moreHubs: string;
    showLess: string;
    moviesTab: string;
    tvTab: string;
    loadMore: string;
    loadingMore: string;
    allGenres: string;
    sortPopular: string;
    sortTopRated: string;
    sortNewest: string;
  };
}

export const MESSAGES: Record<AppLocale, Messages> = {
  id: {
    nav: {
      home: "Beranda",
      movies: "Film",
      tv: "Serial TV",
      anime: "Anime",
      discover: "Jelajah",
      myList: "Daftar Saya",
      search: "Cari",
      installApp: "Pasang App",
      openSearchLabel: "Buka pencarian cepat",
      more: "Lainnya",
      settings: "Pengaturan",
      profileMenu: "Profil dan pengaturan",
    },
    settings: {
      title: "Pengaturan Pemutar & Tampilan",
      description:
        "Sesuaikan bahasa antarmuka, suasana pemutar, dan subtitle bawaan XarrStreams.",
      languageLabel: "Bahasa Antarmuka",
      languageIndonesian: "Bahasa Indonesia",
      languageEnglish: "English",
      ambientGlowTitle: "Cahaya Bioskop Ambien",
      ambientGlowDesc:
        "Efek cahaya latar lembut di belakang pemutar video 16:9.",
      autoplayTitle: "Putar Otomatis",
      autoplayDesc: "Langsung mulai video saat membuka halaman tonton.",
      defaultSubLabel: "Bahasa Subtitle Bawaan",
      backupTitle: "Cadangkan & Pulihkan Data",
      backupDesc:
        "Ekspor atau gabungkan Daftar Saya dan riwayat Tontonan ke perangkat lain.",
      installTitle: "Pasang Aplikasi XarrStreams",
      installDesc:
        "Jalankan langsung dari layar utama seperti aplikasi mandiri.",
      installButton: "Pasang",
      adFreeTitle: "Tips Menonton Bebas Iklan",
      adFreeDescPrefix:
        "Untuk mengurangi iklan pemutar pihak ketiga, coba ganti server dengan Popup Shield AKTIF, aktifkan DNS Pribadi",
      adFreeDescSuffix:
        "atau gunakan browser pemblokir iklan bawaan seperti Brave.",
      preferencesUpdated: "Preferensi diperbarui",
    },
    footer: {
      disclaimer:
        "XarrStreams tidak meng-host, mengunggah, atau menyimpan file video apa pun. Seluruh metadata berasal dari TMDB dan AniList; pemutaran dan tautan unduhan disematkan dari penyedia pihak ketiga.",
      movies: "Film",
      tvShows: "Serial TV",
      animeHub: "Anime Hub",
      myList: "Daftar Saya",
      dmca: "DMCA & Penafian",
    },
    search: {
      placeholder: "Cari film, serial TV, atau anime...",
      searching: "Mencari katalog...",
      noResultsPrefix: "Tidak ada judul yang cocok untuk",
      quickActions: "Aksi Cepat",
      surpriseMe: "Kejutkan Saya — Pilih Tontonan Acak",
      browseMovies: "Jelajahi Film",
      browseTv: "Jelajahi Serial TV",
      exploreAnime: "Buka Anime Hub",
      openMyList: "Buka Daftar Saya",
      moviesGroup: "Film",
      tvGroup: "Serial TV",
      animeGroup: "Anime",
      pickedToastPrefix: "Dipilihkan untukmu:",
      randomError: "Gagal memilih judul acak saat ini",
    },
    home: {
      play: "Putar",
      trailer: "Trailer",
      moreInfo: "Info",
      fallbackHeroTitle: "XarrStreams Cinema",
      fallbackHeroDesc:
        "Tonton film, serial TV, dan anime dengan mudah. Gunakan Pencarian (⌘K) atau langsung masuk ke Anime Hub.",
      exploreAnimeHub: "Buka Anime Hub",
      watchFeatured: "Tonton Pilihan",
      fallbackOverview:
        "Tonton langsung dengan subtitle multi-bahasa dan pilihan mirror unduhan.",
      continueWatching: "Lanjutkan Menonton",
      clearAll: "Hapus Semua",
      confirmClear: "Yakin Hapus?",
      resume: "Lanjutkan",
      minsLeftSuffix: "m tersisa",
      movieLabel: "Film",
      episodeLabel: "Episode",
      becauseYouWatchedPrefix: "Karena kamu menonton",
      tastePrompt: "Pilih hingga 3 genre favoritmu",
      tasteSubtitle:
        "Personalisasi rak tontonan sesuai seleramu, atau biarkan Kejutkan Saya memilih.",
      surpriseMe: "Kejutkan Saya",
      tasteShelfPrefix: "Karena kamu menyukai",
      studiosNetworks: "Studio & Jaringan",
      browseAll: "Lihat semua",
      comingSoon: "Segera Tayang",
      viewCalendar: "Lihat Kalender Rilis",
      carouselErrorPrefix: "Gagal memuat",
      carouselErrorSuffix: "saat ini. Silakan coba lagi sebentar lagi.",
      carouselEmpty: "Belum ada judul tersedia di koleksi ini.",
      shelfTitles: {
        "Top 10 Today": "Top 10 Hari Ini",
        "Trending now": "Sedang Tren",
        "New seasons": "Musim Terbaru",
        "Trending Anime": "Anime Populer",
        "Drama TV": "Serial Drama",
        "Sci-Fi & fantasy TV": "Serial Sci-Fi & Fantasi",
        "Comedy TV": "Serial Komedi",
        "Action movies": "Film Aksi",
        "Adventure movies": "Film Petualangan",
        "Thriller movies": "Film Thriller",
        "Animation TV": "Animasi TV",
        "Top All-Time Anime": "Anime Terbaik Sepanjang Masa",
        "Anime Movies": "Film Anime",
      },
    },
    anime: {
      scheduleTitle: "Jadwal Anime Minggu Ini",
      scheduleLoading: "Memuat jadwal tayang",
      scheduleFailed:
        "Jadwal tayang belum bisa dimuat karena AniList sedang membatasi permintaan. Tunggu sekitar satu menit, lalu coba lagi.",
      today: "Hari ini",
      noSchedule: "Tidak ada episode yang dijadwalkan di hari ini. Pilih hari lain.",
      aired: "Sudah tayang",
      showAllDay: "Tampilkan semua episode",
      save: "Simpan",
      saved: "Tersimpan",
      seasonalTitle: "Anime Musiman",
      allFormats: "Semua Format",
      tvSeries: "Serial TV",
      movies: "Film",
      ona: "ONA",
      mostPopular: "Terpopuler",
      highestRated: "Rating Tertinggi",
      trending: "Sedang Tren",
      winter: "Winter (Dingin)",
      spring: "Spring (Semi)",
      summer: "Summer (Panas)",
      fall: "Fall (Gugur)",
      loadMore: "Muat Lebih Banyak",
      loading: "Memuat...",
      noSeasonal: "Belum ada anime musiman untuk filter ini.",
      busy: "Data anime belum bisa dimuat karena AniList sedang membatasi permintaan. Tunggu sekitar satu menit, lalu coba lagi.",
      backupNotice: "AniList sedang tidak bisa diakses, jadi jadwal tayang, daftar musim, dan studio belum tersedia. Sementara ini kami tampilkan anime populer dari TMDB.",
      backupTitle: "Anime Populer",
      tryAgain: "Coba lagi",
      exploreByStudio: "Jelajahi per Studio",
      studiosCountSuffix: "Studio",
      moreStudios: "Studio Lainnya",
      showLess: "Tampilkan Sedikit",
      noStudioTitles: "Belum ada judul ditemukan untuk studio ini.",
    },
    catalog: {
      discoverTitle: "Jelajah",
      releaseCalendar: "Kalender Rilis",
      moviesTab: "Film",
      tvTab: "Serial TV",
      allGenres: "Semua Genre",
      allYears: "Semua Tahun",
      allCountries: "Semua Negara",
      anyRating: "Semua Rating",
      rating6: "Rating 6.0+",
      rating7: "Rating 7.0+",
      rating8: "Rating 8.0+",
      mostPopular: "Terpopuler",
      highestRated: "Rating Tertinggi",
      newestReleases: "Rilis Terbaru",
      emptyMessage:
        "Tidak ada judul yang cocok dengan filter ini. Coba longgarkan kriteria pencarian.",
      searchPlaceholder: "Cari judul",
      reelLabel: "Rak judul, putar dengan panah kiri dan kanan",
      seeAll: "Lihat semua",
      resultsFor: "Hasil untuk \"{query}\"",
      clearSearch: "Hapus pencarian",
      slotType: "Jenis tontonan",
      slotGenre: "Genre",
      slotCountry: "Negara",
      slotSort: "Urutan",
      slotYear: "Tahun rilis",
      slotRating: "Rating minimum",
      wordMovie: "film",
      wordTv: "serial TV",
      wordAnyGenre: "apa saja",
      wordAnyCountry: "mana saja",
      wordPopular: "paling populer",
      wordTopRated: "ratingnya tertinggi",
      wordNewest: "paling baru",
      wordThisSeason: "tayang musim ini",
      animeThisSeason: "anime yang tayang musim ini",
      wallEmpty: "Tidak ada judul yang cocok. Ganti salah satu kata atau saringannya.",
      wallFailed: "Judul belum bisa dimuat. Periksa koneksi, lalu coba lagi.",
    },
    nobar: {
      askTitle: "Nobar, yuk",
      invitedTitle: "Kamu diundang nobar",
      joinHint: "Isi nama untuk bergabung.",
      endedTitle: "Nobar selesai",
      fullTitle: "Kursinya habis",
      movedTitle: "Pindah ke tab lain",
      lostTitle: "Nobar terputus",
      alone: "Lanjut menonton sendiri",
      dismiss: "Tutup",
      invite: "Ajak",
      chatTab: "Obrolan",
      offline: "terputus",
      start: "Nobar",
      intro: "Tonton bareng teman dari perangkat masing-masing. Kamu yang mengatur play, pause, dan episode.",
      invited: "Kamu diundang nobar. Isi nama untuk bergabung.",
      yourName: "Nama kamu",
      create: "Buat room",
      join: "Gabung",
      leave: "Keluar",
      close: "Tutup nobar",
      copyLink: "Salin link",
      members: "Peserta",
      host: "host",
      you: "kamu",
      chat: "Chat nobar",
      chatEmpty: "Belum ada pesan.",
      message: "Tulis pesan",
      send: "Kirim pesan",
      react: "Kirim reaksi",
      slowDown: "Pesan belum terkirim. Tunggu sebentar.",
      connecting: "Menyambungkan…",
      reconnecting: "Menyambung ulang…",
      hosting: "Kamu host. Semua orang mengikuti videomu.",
      synced: "Tersinkron dengan host",
      notFollowing: "Kamu menonton sendiri.",
      follow: "Ikuti host",
      clickVideo: "Klik video sekali untuk mulai sinkron",
      hostGone: "Host terputus. Video tetap berjalan.",
      serverFollowsHost: "Selama nobar, server mengikuti pilihan host.",
      serverUnsupported: "Server ini belum bisa dipakai nobar.",
      notFound: "Room ini tidak ada atau sudah berakhir.",
      full: "Room ini sudah penuh (10 orang).",
      replaced: "Nobar dibuka di tab lain.",
      tooFast: "Terlalu banyak pesan. Coba gabung lagi.",
      error: "Nobar terputus. Coba gabung lagi.",
    },
    watch: {
      tabStory: "Cerita",
      tabCast: "Pemeran",
      tabSaga: "Saga",
      tabOrder: "Urutan tonton",
      tabReviews: "Ulasan",
      tabNotes: "Catatan saya",
      tabSimilar: "Serupa",
      kindMovie: "Film",
      kindSeries: "Serial",
      copyLink: "Salin tautan",
      shortcuts: "Pintasan",
      fullscreen: "Layar penuh",
      fullscreenTip: "Layar penuh dengan subtitle tetap terlihat",
      popupShieldEnabled: "Pelindung Popup aktif. Tab popup dan pengalihan diblokir.",
      popupShieldDisabled: "Pelindung Popup dimatikan demi kompatibilitas.",
      fullSaga: "Lihat saga lengkap",
      upNext: "Berikutnya",
      playNow: "Putar sekarang",
      cancel: "Batal",
      nowWatching: "Sedang ditonton",
      prevEp: "Ep Sebelumnya",
      nextEp: "Ep Berikutnya",
      theater: "Mode Teater",
      popupShield: "Pelindung Popup",
      popupShieldOn: "AKTIF",
      popupShieldOff: "NONAKTIF",
      popupShieldAlternate: "Pelindung Popup: ganti ke server alternatif",
      popupShieldTip:
        "Jika video gagal dimuat atau diputar, coba matikan Pelindung Popup atau ganti server.",
      seasonLabel: "Musim",
      episodeLabel: "Episode",
      download: "Unduh",
      trailer: "Trailer",
      inMyList: "Di Daftar Saya",
      addToMyList: "+ Daftar Saya",
      playlist: "Playlist",
      shareCard: "Kartu Bagikan",
      fallbackSynopsis: "Tonton langsung dalam kualitas HD melalui pemutar XarrStreams.",
      watchOrder: "Musim & Urutan Tonton",
      moreLikeThis: "Rekomendasi Serupa",
      linkCopied: "Tautan tonton disalin ke papan klip",
      linkCopyFailed: "Gagal menyalin tautan",
      tryNextServer: "Ganti Server",
      shareTimestamp: "Bagikan di",
      timestampCopied: "Tautan dengan waktu putar disalin",
      shortcutsHint:
        "Pintasan: T Teater · N/P Episode · S Pelindung Popup · D Unduh · C Kartu · 1-4 Server · ? Bantuan",
      personalRatingTitle: "Penilaian Pribadi & Catatan",
      personalRatingPlaceholder: "Tulis catatan tonton pribadi singkat (opsional)...",
      personalRatingSave: "Simpan Catatan",
      personalRatingUpdate: "Perbarui Catatan",
      personalRatingClear: "Hapus",
      personalRatingError: "Pilih rating bintang 1 sampai 5 terlebih dahulu.",
      communityReviewsTitle: "Ulasan Komunitas",
      reviewSingular: "ulasan",
      reviewPlural: "ulasan",
      readFullReview: "Baca ulasan lengkap",
      hideFullReview: "Sembunyikan ulasan",
      revealSpoilerReview: "Lihat ulasan spoiler",
      reviewSource: "Sumber",
      miniPlayerClose: "Tutup mini player",
    },
    preview: {
      playNow: "Tonton Sekarang",
      download: "Unduh",
      trailer: "Trailer",
      studioLabel: "Studio",
      fallbackSynopsis: "Sinopsis belum tersedia untuk judul ini.",
    },
    myList: {
      title: "Daftar Saya",
      subtitle:
        "Kelola antrean tontonan, jadwal tayang anime pribadi, playlist, catatan tonton, riwayat, dan statistik.",
      tabQueue: "Antrean",
      tabAiring: "Jadwal Tayang",
      tabPlaylists: "Playlist",
      tabDiary: "Catatan",
      tabHistory: "Riwayat",
      tabStats: "Statistik",
      emptyTitle: "Daftar tontonanmu masih kosong",
      emptyDesc:
        "Simpan film, serial TV, atau anime dari mana saja di XarrStreams, lalu seret dan atur urutannya di sini.",
      exploreCatalog: "Jelajahi Katalog",
      browseAnime: "Buka Anime Hub",
      watch: "Tonton",
      orderSaved: "Urutan daftar tontonan disimpan",
    },
    airingTracker: {
      emptyTitle: "Belum ada anime yang dilacak",
      emptyDesc:
        "Simpan anime ke Daftar Saya atau mulai tonton episode apa saja agar jadwal rilis terbarunya muncul otomatis di sini.",
      browseAnime: "Buka Anime Hub",
      loading: "Memeriksa jadwal rilis AniList...",
      error: "Jadwal rilis AniList sedang tidak tersedia.",
      airingNow: "Sedang Tayang",
      caughtUp: "Sudah terbaru",
      episodesBehind: "ep tertinggal",
      watchEp: "Tonton Ep",
      nextEpIn: "Ep",
      completedOrUpcoming: "Selesai / Mendatang",
    },
    stats: {
      totalWatchTime: "Total Waktu Tonton",
      savedTitles: "Judul Tersimpan",
      completedEpisodes: "Episode Selesai",
      avgRating: "Rata-rata Rating",
      collectionSplit: "Pembagian Koleksi",
      topGenres: "Genre Teratas",
      savedLabel: "disimpan",
      watchedLabel: "ditonton",
      emptySplit: "Tambahkan judul ke Daftar Saya untuk melihat komposisi koleksi.",
      emptyGenres:
        "Distribusi genre akan muncul setelah judul dengan tag genre disimpan.",
      movies: "Film",
      tvShows: "Serial TV",
      anime: "Anime",
    },
    profile: {
      profileTitle: "Profil Penonton",
      localNoticeTitle: "Tersimpan di Browser Ini",
      localNoticeDesc:
        "Profil, XP, dan badge hanya ada di browser ini. Menghapus data browser juga akan menghapusnya.",
      levelLabel: "Level",
      streakLabel: "Daily Streak",
      dailyCapLabel: "XP Menonton Hari Ini",
      nextTierLabel: "Menuju",
      maxTierReached: "Tier tertinggi tercapai",
      equippedTitle: "Gelar Aktif",
      noTitleEquipped: "Belum ada gelar dipasang",
      downloadRankCard: "Unduh Kartu Profil PNG",
      editProfileTitle: "Edit Profil",
      nameLabel: "Nama Tampilan",
      bioLabel: "Bio Singkat",
      saveProfile: "Simpan Profil",
      profileSaved: "Profil berhasil diperbarui",
      badgesTitle: "Galeri Badge Pencapaian",
      badgesSubtitle: "Klik badge yang sudah terbuka untuk memasang atau melepas gelar.",
      badgeEquipped: "Terpasang",
      badgeUnequipped: "Gelar dilepas",
      badgeLocked: "Terkunci",
      xpLogTitle: "Aktivitas XP Terbaru",
      xpLogEmpty: "Mulai tonton video atau tulis Diary untuk mulai mengumpulkan XP.",
      tabOverview: "Ringkasan",
      tabBadges: "Badge & Gelar",
      tabSettings: "Pengaturan Profil",
      filterAll: "Semua",
      filterUnlocked: "Terbuka",
      filterLocked: "Terkunci",
      xpRemaining: "XP lagi",
      unlockedCountLabel: "Badge Terbuka",
      bordersTitle: "Border Foto Profil Animasi (GIF)",
      bordersSubtitle:
        "Pilih border yang sudah terbuka untuk dipasang, atau klik border terkunci untuk preview di avatar Anda.",
      previewingBorder: "Sedang preview border terkunci:",
      cancelPreview: "Batal Preview",
      borderEquipped: "Border profil dipasang",
      borderCleared: "Border profil dilepas",
      borderLockedPreview: "Preview (Terkunci)",
    },
    shareCard: {
      title: "Buat Kartu Bagikan",
      description:
        "Ekspor poster sinema yang rapi untuk WhatsApp, Instagram Story, atau X.",
      formatAria: "Format kartu bagikan",
      story: "Story 9:16",
      landscape: "Lanskap 16:9",
      downloadPng: "Unduh PNG",
      downloaded: "Kartu bagikan PNG berhasil diunduh",
      exportFailed: "Tidak dapat mengekspor PNG saat ini",
      featuredStream: "Tayangan Pilihan",
      myRating: "RATING SAYA",
    },
    hub: {
      backToDiscover: "Kembali ke Jelajah",
      moreHubs: "Lainnya",
      showLess: "Tampilkan Lebih Sedikit",
      moviesTab: "Film",
      tvTab: "Serial TV",
      loadMore: "Muat Lebih Banyak",
      loadingMore: "Memuat...",
      allGenres: "Semua Genre",
      sortPopular: "Terpopuler",
      sortTopRated: "Rating Tertinggi",
      sortNewest: "Terbaru",
    },
  },
  en: {
    nav: {
      home: "Home",
      movies: "Movies",
      tv: "TV",
      anime: "Anime",
      discover: "Discover",
      myList: "My List",
      search: "Search",
      installApp: "Install App",
      openSearchLabel: "Open command search",
      more: "More",
      settings: "Settings",
      profileMenu: "Profile and settings",
    },
    settings: {
      title: "Playback & Display Settings",
      description:
        "Customize your interface language, XarrStreams atmosphere, and subtitle defaults.",
      languageLabel: "Interface Language",
      languageIndonesian: "Bahasa Indonesia",
      languageEnglish: "English",
      ambientGlowTitle: "Ambient Cinema Glow",
      ambientGlowDesc: "Soft backdrop glow behind the 16:9 video player.",
      autoplayTitle: "Autoplay Player",
      autoplayDesc: "Start playback automatically when opening a watch page.",
      defaultSubLabel: "Default Subtitle Language",
      backupTitle: "Backup & Restore Data",
      backupDesc:
        "Export or merge your My List and Continue Watching history across devices.",
      installTitle: "Install XarrStreams App",
      installDesc: "Launch directly from your home screen in standalone mode.",
      installButton: "Install",
      adFreeTitle: "Ad-Free Viewing Tips",
      adFreeDescPrefix:
        "To eliminate third-party player ads, try alternate servers with Popup Shield ON, enable Private DNS",
      adFreeDescSuffix:
        "or watch inside a browser with built-in ad blocking such as Brave.",
      preferencesUpdated: "Preferences updated",
    },
    footer: {
      disclaimer:
        "XarrStreams does not host, upload, or store any video files. All metadata is provided by TMDB and AniList; playback and download mirrors are embedded from third-party providers.",
      movies: "Movies",
      tvShows: "TV Shows",
      animeHub: "Anime Hub",
      myList: "My List",
      dmca: "DMCA & Disclaimer",
    },
    search: {
      placeholder: "Search movies, TV shows, or anime...",
      searching: "Searching catalog...",
      noResultsPrefix: "No titles found for",
      quickActions: "Quick Actions",
      surpriseMe: "Surprise Me — Pick Something Great",
      browseMovies: "Browse Movies",
      browseTv: "Browse TV Shows",
      exploreAnime: "Explore Anime Hub",
      openMyList: "Open My List",
      moviesGroup: "Movies",
      tvGroup: "TV Shows",
      animeGroup: "Anime",
      pickedToastPrefix: "Picked for you:",
      randomError: "Unable to pick a random title right now",
    },
    home: {
      play: "Play",
      trailer: "Trailer",
      moreInfo: "More info",
      fallbackHeroTitle: "XarrStreams Cinema",
      fallbackHeroDesc:
        "Stream movies, television series, and anime effortlessly. Use Search (⌘K) or jump straight into the Anime Hub.",
      exploreAnimeHub: "Explore Anime Hub",
      watchFeatured: "Watch Featured",
      fallbackOverview:
        "Watch instantly with multi-language subtitles and multi-mirror downloads.",
      continueWatching: "Continue Watching",
      clearAll: "Clear All",
      confirmClear: "Confirm Clear?",
      resume: "Resume",
      minsLeftSuffix: "m left",
      movieLabel: "Movie",
      episodeLabel: "Episode",
      becauseYouWatchedPrefix: "Because you watched",
      tastePrompt: "Pick up to 3 favorite genres",
      tasteSubtitle:
        "Personalize a transparent shelf tailored to your taste, or let Surprise Me pick.",
      surpriseMe: "Surprise Me",
      tasteShelfPrefix: "Because you like",
      studiosNetworks: "Studios & Networks",
      browseAll: "Browse all",
      comingSoon: "Coming Soon",
      viewCalendar: "View Release Calendar",
      carouselErrorPrefix: "Unable to load",
      carouselErrorSuffix: "right now. Please try again shortly.",
      carouselEmpty: "No titles available in this collection right now.",
      shelfTitles: {
        "Top 10 Today": "Top 10 Today",
        "Trending now": "Trending now",
        "New seasons": "New seasons",
        "Trending Anime": "Trending Anime",
        "Drama TV": "Drama TV",
        "Sci-Fi & fantasy TV": "Sci-Fi & fantasy TV",
        "Comedy TV": "Comedy TV",
        "Action movies": "Action movies",
        "Adventure movies": "Adventure movies",
        "Thriller movies": "Thriller movies",
        "Animation TV": "Animation TV",
        "Top All-Time Anime": "Top All-Time Anime",
        "Anime Movies": "Anime Movies",
      },
    },
    anime: {
      scheduleTitle: "This Week in Anime",
      scheduleLoading: "Loading the airing schedule",
      scheduleFailed:
        "The airing schedule could not be loaded because AniList is limiting requests. Wait about a minute, then try again.",
      today: "Today",
      noSchedule: "No episodes are scheduled on this day. Pick another day.",
      aired: "Aired",
      showAllDay: "Show all episodes",
      save: "Save",
      saved: "Saved",
      seasonalTitle: "Seasonal Anime",
      allFormats: "All Formats",
      tvSeries: "TV Series",
      movies: "Movies",
      ona: "ONA",
      mostPopular: "Most Popular",
      highestRated: "Highest Rated",
      trending: "Trending",
      winter: "Winter",
      spring: "Spring",
      summer: "Summer",
      fall: "Fall",
      loadMore: "Load More",
      loading: "Loading...",
      noSeasonal: "No seasonal titles available for these filters.",
      busy: "Anime data could not be loaded because AniList is limiting requests. Wait about a minute, then try again.",
      backupNotice: "AniList is unavailable right now, so the airing schedule, seasons, and studios can't be shown. Here are popular anime from TMDB in the meantime.",
      backupTitle: "Popular Anime",
      tryAgain: "Try again",
      exploreByStudio: "Explore by Studio",
      studiosCountSuffix: "Studios",
      moreStudios: "More Studios",
      showLess: "Show Less",
      noStudioTitles: "No titles found for this studio right now.",
    },
    catalog: {
      discoverTitle: "Discover",
      releaseCalendar: "Release Calendar",
      moviesTab: "Movies",
      tvTab: "TV Shows",
      allGenres: "All Genres",
      allYears: "All Years",
      allCountries: "All Countries",
      anyRating: "Any Rating",
      rating6: "6.0+ Rating",
      rating7: "7.0+ Rating",
      rating8: "8.0+ Rating",
      mostPopular: "Most Popular",
      highestRated: "Highest Rated",
      newestReleases: "Newest Releases",
      emptyMessage:
        "No titles match these filters. Try widening them.",
      searchPlaceholder: "Search titles",
      reelLabel: "Title reel, turn it with the left and right arrow keys",
      seeAll: "See all",
      resultsFor: "Results for \"{query}\"",
      clearSearch: "Clear search",
      slotType: "Type",
      slotGenre: "Genre",
      slotCountry: "Country",
      slotSort: "Order",
      slotYear: "Release year",
      slotRating: "Minimum rating",
      wordMovie: "movies",
      wordTv: "TV shows",
      wordAnyGenre: "any kind of",
      wordAnyCountry: "anywhere",
      wordPopular: "popular",
      wordTopRated: "top rated",
      wordNewest: "new",
      wordThisSeason: "airing this season",
      animeThisSeason: "anime airing this season",
      wallEmpty: "No titles match. Change one of the words or filters.",
      wallFailed: "Titles could not be loaded. Check your connection, then try again.",
    },
    nobar: {
      askTitle: "Watch together",
      invitedTitle: "You are invited",
      joinHint: "Enter your name to join.",
      endedTitle: "The party is over",
      fullTitle: "No seats left",
      movedTitle: "Moved to another tab",
      lostTitle: "Connection lost",
      alone: "Keep watching on my own",
      dismiss: "Close",
      invite: "Invite",
      chatTab: "Chat",
      offline: "offline",
      start: "Watch together",
      intro: "Watch with friends on your own devices. You control play, pause and episodes.",
      invited: "You are invited to watch together. Enter your name to join.",
      yourName: "Your name",
      create: "Create room",
      join: "Join",
      leave: "Leave",
      close: "Close watch together",
      copyLink: "Copy link",
      members: "People",
      host: "host",
      you: "you",
      chat: "Watch party chat",
      chatEmpty: "No messages yet.",
      message: "Write a message",
      send: "Send message",
      react: "Send reaction",
      slowDown: "Message not sent. Wait a moment.",
      connecting: "Connecting…",
      reconnecting: "Reconnecting…",
      hosting: "You are the host. Everyone follows your video.",
      synced: "In sync with the host",
      notFollowing: "You are watching on your own.",
      follow: "Follow the host",
      clickVideo: "Click the video once to start syncing",
      hostGone: "The host disconnected. The video keeps playing.",
      serverFollowsHost: "The host chooses the server while watching together.",
      serverUnsupported: "This server does not support watching together yet.",
      notFound: "This room does not exist or has ended.",
      full: "This room is full (10 people).",
      replaced: "This room is open in another tab.",
      tooFast: "Too many messages. Try joining again.",
      error: "The connection was lost. Try joining again.",
    },
    watch: {
      tabStory: "Story",
      tabCast: "Cast",
      tabSaga: "Saga",
      tabOrder: "Watch order",
      tabReviews: "Reviews",
      tabNotes: "My notes",
      tabSimilar: "Similar",
      kindMovie: "Movie",
      kindSeries: "Series",
      copyLink: "Copy link",
      shortcuts: "Shortcuts",
      fullscreen: "Fullscreen",
      fullscreenTip: "Fullscreen with subtitles still visible",
      popupShieldEnabled: "Popup Shield enabled — blocking popup tabs & redirects",
      popupShieldDisabled: "Popup Shield disabled for compatibility",
      fullSaga: "View full saga",
      upNext: "Up next",
      playNow: "Play now",
      cancel: "Cancel",
      nowWatching: "Now watching",
      prevEp: "Prev Ep",
      nextEp: "Next Ep",
      theater: "Theater",
      popupShield: "Popup Shield",
      popupShieldOn: "ON",
      popupShieldOff: "OFF",
      popupShieldAlternate: "Popup Shield: switch to alternate server",
      popupShieldTip:
        "If video fails to load or play, try disabling Popup Shield or switching servers.",
      seasonLabel: "Season",
      episodeLabel: "Episode",
      download: "Download",
      trailer: "Trailer",
      inMyList: "In My List",
      addToMyList: "+ My List",
      playlist: "Playlist",
      shareCard: "Share Card",
      fallbackSynopsis: "Stream in HD directly through the XarrStreams player.",
      watchOrder: "Seasons & Watch Order",
      moreLikeThis: "More Like This",
      linkCopied: "Watch link copied to clipboard",
      linkCopyFailed: "Unable to copy link",
      tryNextServer: "Next Server",
      shareTimestamp: "Share at",
      timestampCopied: "Timestamped watch link copied",
      shortcutsHint:
        "Shortcuts: T Theater · N/P Episode · S Popup Shield · D Download · C Card · 1-4 Server · ? Help",
      personalRatingTitle: "Personal Rating & Diary",
      personalRatingPlaceholder: "Write a short private watch note (optional)...",
      personalRatingSave: "Save Entry",
      personalRatingUpdate: "Update Diary",
      personalRatingClear: "Clear",
      personalRatingError: "Select a star rating between 1 and 5 first.",
      communityReviewsTitle: "Community Reviews",
      reviewSingular: "review",
      reviewPlural: "reviews",
      readFullReview: "Read full review",
      hideFullReview: "Hide full review",
      revealSpoilerReview: "Reveal spoiler review",
      reviewSource: "Source",
      miniPlayerClose: "Close mini player",
    },
    preview: {
      playNow: "Play Now",
      download: "Download",
      trailer: "Trailer",
      studioLabel: "Studio",
      fallbackSynopsis: "Synopsis is currently unavailable for this title.",
    },
    myList: {
      title: "My List",
      subtitle:
        "Manage your watch queue, personal airing schedule, playlists, personal diary, watch history, and viewing stats.",
      tabQueue: "Watch Queue",
      tabAiring: "Airing",
      tabPlaylists: "Playlists",
      tabDiary: "Diary",
      tabHistory: "History",
      tabStats: "Watch Stats",
      emptyTitle: "Your watchlist is empty",
      emptyDesc:
        "Save movies, TV shows, or anime from anywhere on XarrStreams, then drag and reorder your watch queue here.",
      exploreCatalog: "Explore Catalog",
      browseAnime: "Browse Anime",
      watch: "Watch",
      orderSaved: "Watchlist order saved",
    },
    airingTracker: {
      emptyTitle: "No anime tracked yet",
      emptyDesc:
        "Save an anime to My List or start watching any episode to track upcoming releases and episode progress here.",
      browseAnime: "Browse Anime",
      loading: "Checking AniList release schedule...",
      error: "AniList release schedule is temporarily unavailable.",
      airingNow: "Releasing",
      caughtUp: "Caught up",
      episodesBehind: "ep behind",
      watchEp: "Watch Ep",
      nextEpIn: "Ep",
      completedOrUpcoming: "Completed / Upcoming",
    },
    stats: {
      totalWatchTime: "Total Watch Time",
      savedTitles: "Saved Titles",
      completedEpisodes: "Completed Episodes",
      avgRating: "Avg Diary Rating",
      collectionSplit: "Collection Split",
      topGenres: "Top Genres",
      savedLabel: "saved",
      watchedLabel: "watched",
      emptySplit: "Add titles to My List to visualize your collection split.",
      emptyGenres:
        "Genre distribution appears once titles with genre tags are saved.",
      movies: "Movies",
      tvShows: "TV Shows",
      anime: "Anime",
    },
    profile: {
      profileTitle: "Viewer Profile",
      localNoticeTitle: "Saved in This Browser",
      localNoticeDesc:
        "Your profile, XP, and badges exist only in this browser. Clearing browser data also deletes them.",
      levelLabel: "Level",
      streakLabel: "Daily Streak",
      dailyCapLabel: "Today's Watch XP",
      nextTierLabel: "Next",
      maxTierReached: "Highest tier reached",
      equippedTitle: "Equipped Title",
      noTitleEquipped: "No title equipped yet",
      downloadRankCard: "Download Rank Card PNG",
      editProfileTitle: "Edit Profile",
      nameLabel: "Display Name",
      bioLabel: "Short Bio",
      saveProfile: "Save Profile",
      profileSaved: "Profile updated",
      badgesTitle: "Achievement Badge Gallery",
      badgesSubtitle: "Click any unlocked badge to equip or remove it as your Title.",
      badgeEquipped: "Equipped",
      badgeUnequipped: "Title cleared",
      badgeLocked: "Locked",
      xpLogTitle: "Recent XP Activity",
      xpLogEmpty: "Watch videos or write Diary entries to start earning XP.",
      tabOverview: "Overview",
      tabBadges: "Badges & Title",
      tabSettings: "Profile Settings",
      filterAll: "All",
      filterUnlocked: "Unlocked",
      filterLocked: "Locked",
      xpRemaining: "XP left",
      unlockedCountLabel: "Badges Unlocked",
      bordersTitle: "Animated Avatar Borders (GIF)",
      bordersSubtitle:
        "Click an unlocked border to equip it, or click a locked border to preview it live on your avatar.",
      previewingBorder: "Previewing locked border:",
      cancelPreview: "Exit Preview",
      borderEquipped: "Avatar border equipped",
      borderCleared: "Avatar border removed",
      borderLockedPreview: "Preview (Locked)",
    },
    shareCard: {
      title: "Create Share Card",
      description:
        "Export a clean cinema poster card for WhatsApp, Instagram Story, or X.",
      formatAria: "Share card format",
      story: "Story 9:16",
      landscape: "Landscape 16:9",
      downloadPng: "Download PNG",
      downloaded: "Downloaded share card PNG",
      exportFailed: "Unable to export PNG right now",
      featuredStream: "Featured Stream",
      myRating: "MY RATING",
    },
    hub: {
      backToDiscover: "Back to Discover",
      moreHubs: "More Hubs",
      showLess: "Show Less",
      moviesTab: "Movies",
      tvTab: "TV Shows",
      loadMore: "Load More",
      loadingMore: "Loading...",
      allGenres: "All Genres",
      sortPopular: "Most Popular",
      sortTopRated: "Top Rated",
      sortNewest: "Newest",
    },
  },
};

export function translateShelfTitle(title: string, locale: AppLocale): string {
  return MESSAGES[locale].home.shelfTitles[title] || title;
}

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
    settingsLabel: string;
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
    airingToday: string;
    today: string;
    tomorrow: string;
    liveSchedule: string;
    noSchedule: string;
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
    exploreByStudio: string;
    studiosCountSuffix: string;
    moreStudios: string;
    showLess: string;
    noStudioTitles: string;
  };
  catalog: {
    moviesTitle: string;
    moviesDesc: string;
    tvTitle: string;
    tvDesc: string;
    discoverTitle: string;
    discoverDesc: string;
    releaseCalendar: string;
    moviesTab: string;
    tvTab: string;
    allGenres: string;
    allYears: string;
    anyRating: string;
    rating6: string;
    rating7: string;
    rating8: string;
    mostPopular: string;
    highestRated: string;
    newestReleases: string;
    emptyMessage: string;
  };
  watch: {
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
    signInGoogle: string;
    signOut: string;
    profileTitle: string;
    guestBannerTitle: string;
    guestBannerDesc: string;
    oauthNotConfigured: string;
    welcomeToast: string;
    levelLabel: string;
    streakLabel: string;
    dailyCapLabel: string;
    nextTierLabel: string;
    maxTierReached: string;
    equippedTitle: string;
    noTitleEquipped: string;
    sharePublicUrl: string;
    publicUrlCopied: string;
    downloadRankCard: string;
    editProfileTitle: string;
    nameLabel: string;
    usernameLabel: string;
    bioLabel: string;
    publicToggleLabel: string;
    saveProfile: string;
    savingProfile: string;
    profileSaved: string;
    badgesTitle: string;
    badgesSubtitle: string;
    badgeEquipped: string;
    badgeUnequipped: string;
    badgeLocked: string;
    xpLogTitle: string;
    xpLogEmpty: string;
    publicProfileTitle: string;
    joinCta: string;
    tabOverview: string;
    tabBadges: string;
    tabSettings: string;
    filterAll: string;
    filterUnlocked: string;
    filterLocked: string;
    adminPanel: string;
    xpRemaining: string;
    publicUrlPreview: string;
    adminRequiredError: string;
    unlockedCountLabel: string;
    bordersTitle: string;
    bordersSubtitle: string;
    previewingBorder: string;
    cancelPreview: string;
    borderEquipped: string;
    borderCleared: string;
    borderLockedPreview: string;
    leaderboardLabel: string;
  };
  admin: {
    title: string;
    subtitle: string;
    backToProfile: string;
    refresh: string;
    kpiUsers: string;
    kpiActiveToday: string;
    kpiTotalXp: string;
    kpiSavedItems: string;
    tabUsers: string;
    tabActivity: string;
    tabSystem: string;
    searchPlaceholder: string;
    adjustXp: string;
    adjustXpDesc: string;
    xpDeltaLabel: string;
    reasonLabel: string;
    applyXp: string;
    makeAdmin: string;
    revokeAdmin: string;
    deleteUser: string;
    confirmDeleteTitle: string;
    confirmDeleteDesc: string;
    cancel: string;
    systemHealthy: string;
    systemMissing: string;
    noUsersFound: string;
    noActivity: string;
    roleAdmin: string;
    roleUser: string;
    publicLabel: string;
    privateLabel: string;
    updatedSuccess: string;
    deletedSuccess: string;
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
      settingsLabel: "Pengaturan pemutar & bahasa",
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
      airingToday: "Tayang Hari Ini",
      today: "Hari Ini",
      tomorrow: "Besok",
      liveSchedule: "Jadwal Langsung AniList",
      noSchedule: "Belum ada jadwal tayang untuk hari ini.",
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
      exploreByStudio: "Jelajahi per Studio",
      studiosCountSuffix: "Studio",
      moreStudios: "Studio Lainnya",
      showLess: "Tampilkan Sedikit",
      noStudioTitles: "Belum ada judul ditemukan untuk studio ini.",
    },
    catalog: {
      moviesTitle: "Film",
      moviesDesc:
        "Saring film layar lebar berdasarkan genre, tahun rilis, dan rating penonton.",
      tvTitle: "Serial TV",
      tvDesc:
        "Jelajahi musim terbaru, miniseri, dan drama serial favorit.",
      discoverTitle: "Jelajah",
      discoverDesc:
        "Gabungkan format media, genre, tahun rilis, dan batas rating.",
      releaseCalendar: "Kalender Rilis",
      moviesTab: "Film",
      tvTab: "Serial TV",
      allGenres: "Semua Genre",
      allYears: "Semua Tahun",
      anyRating: "Semua Rating",
      rating6: "Rating 6.0+",
      rating7: "Rating 7.0+",
      rating8: "Rating 8.0+",
      mostPopular: "Terpopuler",
      highestRated: "Rating Tertinggi",
      newestReleases: "Rilis Terbaru",
      emptyMessage:
        "Tidak ada judul yang cocok dengan filter ini. Coba longgarkan kriteria pencarian.",
    },
    watch: {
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
      signInGoogle: "Masuk dengan Google",
      signOut: "Keluar",
      profileTitle: "Profil Penonton",
      guestBannerTitle: "Mode Tamu Aktif",
      guestBannerDesc:
        "XP dan Badge Anda saat ini disimpan di browser ini. Masuk dengan Google untuk sinkronisasi cloud dan profil publik.",
      oauthNotConfigured:
        "Login Google belum dikonfigurasi pada environment server ini.",
      welcomeToast: "Berhasil masuk dengan Google dan menyinkronkan profil.",
      levelLabel: "Level",
      streakLabel: "Daily Streak",
      dailyCapLabel: "XP Menonton Hari Ini",
      nextTierLabel: "Menuju",
      maxTierReached: "Tier tertinggi tercapai",
      equippedTitle: "Gelar Aktif",
      noTitleEquipped: "Belum ada gelar dipasang",
      sharePublicUrl: "Salin Tautan Profil",
      publicUrlCopied: "Tautan profil publik disalin ke papan klip",
      downloadRankCard: "Unduh Kartu Profil PNG",
      editProfileTitle: "Edit Profil",
      nameLabel: "Nama Tampilan",
      usernameLabel: "Username Publik",
      bioLabel: "Bio Singkat",
      publicToggleLabel: "Tampilkan profil publik di /u/username",
      saveProfile: "Simpan Profil",
      savingProfile: "Menyimpan...",
      profileSaved: "Profil berhasil diperbarui",
      badgesTitle: "Galeri Badge Pencapaian",
      badgesSubtitle: "Klik badge yang sudah terbuka untuk memasang atau melepas gelar.",
      badgeEquipped: "Terpasang",
      badgeUnequipped: "Gelar dilepas",
      badgeLocked: "Terkunci",
      xpLogTitle: "Aktivitas XP Terbaru",
      xpLogEmpty: "Mulai tonton video atau tulis Diary untuk mulai mengumpulkan XP.",
      publicProfileTitle: "Profil Publik XarrStreams",
      joinCta: "Buat Profil di XarrStreams",
      tabOverview: "Ringkasan",
      tabBadges: "Badge & Gelar",
      tabSettings: "Pengaturan Profil",
      filterAll: "Semua",
      filterUnlocked: "Terbuka",
      filterLocked: "Terkunci",
      adminPanel: "Panel Admin",
      xpRemaining: "XP lagi",
      publicUrlPreview: "Tautan publik:",
      adminRequiredError: "Akses khusus Admin XarrStreams.",
      unlockedCountLabel: "Badge Terbuka",
      bordersTitle: "Border Foto Profil Animasi (GIF)",
      bordersSubtitle:
        "Pilih border yang sudah terbuka untuk dipasang, atau klik border terkunci untuk preview di avatar Anda.",
      previewingBorder: "Sedang preview border terkunci:",
      cancelPreview: "Batal Preview",
      borderEquipped: "Border profil dipasang",
      borderCleared: "Border profil dilepas",
      borderLockedPreview: "Preview (Terkunci)",
      leaderboardLabel: "Papan Peringkat",
    },
    admin: {
      title: "Dashboard Admin XarrStreams",
      subtitle: "Kelola pengguna, XP penonton, hak akses admin, aktivitas global, dan kesehatan sistem.",
      backToProfile: "Kembali ke Profil",
      refresh: "Muat Ulang",
      kpiUsers: "Total Pengguna",
      kpiActiveToday: "Aktif Hari Ini",
      kpiTotalXp: "Total XP Global",
      kpiSavedItems: "Item Daftar Saya",
      tabUsers: "Pengguna",
      tabActivity: "Aktivitas XP Global",
      tabSystem: "Status Sistem",
      searchPlaceholder: "Cari nama, email, atau @username...",
      adjustXp: "Atur XP",
      adjustXpDesc: "Tambah atau kurangi XP pengguna secara manual beserta alasannya.",
      xpDeltaLabel: "Perubahan XP",
      reasonLabel: "Alasan",
      applyXp: "Terapkan XP",
      makeAdmin: "Jadikan Admin",
      revokeAdmin: "Cabut Admin",
      deleteUser: "Hapus",
      confirmDeleteTitle: "Hapus Akun Pengguna",
      confirmDeleteDesc: "Semua data profil, XP, Daftar Saya, dan riwayat tontonan akun ini akan dihapus permanen.",
      cancel: "Batal",
      systemHealthy: "Terhubung",
      systemMissing: "Belum Dikonfigurasi",
      noUsersFound: "Tidak ada pengguna yang cocok.",
      noActivity: "Belum ada aktivitas XP tercatat.",
      roleAdmin: "Admin",
      roleUser: "Pengguna",
      publicLabel: "Publik",
      privateLabel: "Privat",
      updatedSuccess: "Data pengguna diperbarui",
      deletedSuccess: "Pengguna berhasil dihapus",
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
      settingsLabel: "Player settings",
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
      airingToday: "Airing Today",
      today: "Today",
      tomorrow: "Tomorrow",
      liveSchedule: "Live AniList Schedule",
      noSchedule: "No airing schedule for this day yet.",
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
      exploreByStudio: "Explore by Studio",
      studiosCountSuffix: "Studios",
      moreStudios: "More Studios",
      showLess: "Show Less",
      noStudioTitles: "No titles found for this studio right now.",
    },
    catalog: {
      moviesTitle: "Movies",
      moviesDesc:
        "Filter feature films by genre, release year, and viewer rating.",
      tvTitle: "TV Shows",
      tvDesc:
        "Browse ongoing seasons, miniseries, and binge-worthy dramas.",
      discoverTitle: "Discover",
      discoverDesc:
        "Combine media format, genre, release year, and rating thresholds.",
      releaseCalendar: "Release Calendar",
      moviesTab: "Movies",
      tvTab: "TV Shows",
      allGenres: "All Genres",
      allYears: "All Years",
      anyRating: "Any Rating",
      rating6: "6.0+ Rating",
      rating7: "7.0+ Rating",
      rating8: "8.0+ Rating",
      mostPopular: "Most Popular",
      highestRated: "Highest Rated",
      newestReleases: "Newest Releases",
      emptyMessage:
        "No titles matched the selected filters. Try widening your criteria or verifying your TMDB API key.",
    },
    watch: {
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
      signInGoogle: "Sign in with Google",
      signOut: "Sign Out",
      profileTitle: "Viewer Profile",
      guestBannerTitle: "Guest Mode Active",
      guestBannerDesc:
        "Your XP and Badges are stored locally in this browser. Sign in with Google for cloud sync and a public profile.",
      oauthNotConfigured:
        "Google Sign-In is not configured on this server environment yet.",
      welcomeToast: "Signed in with Google and synced your profile.",
      levelLabel: "Level",
      streakLabel: "Daily Streak",
      dailyCapLabel: "Today's Watch XP",
      nextTierLabel: "Next",
      maxTierReached: "Highest tier reached",
      equippedTitle: "Equipped Title",
      noTitleEquipped: "No title equipped yet",
      sharePublicUrl: "Copy Profile Link",
      publicUrlCopied: "Public profile link copied to clipboard",
      downloadRankCard: "Download Rank Card PNG",
      editProfileTitle: "Edit Profile",
      nameLabel: "Display Name",
      usernameLabel: "Public Username",
      bioLabel: "Short Bio",
      publicToggleLabel: "Show public profile at /u/username",
      saveProfile: "Save Profile",
      savingProfile: "Saving...",
      profileSaved: "Profile updated",
      badgesTitle: "Achievement Badge Gallery",
      badgesSubtitle: "Click any unlocked badge to equip or remove it as your Title.",
      badgeEquipped: "Equipped",
      badgeUnequipped: "Title cleared",
      badgeLocked: "Locked",
      xpLogTitle: "Recent XP Activity",
      xpLogEmpty: "Watch videos or write Diary entries to start earning XP.",
      publicProfileTitle: "XarrStreams Public Profile",
      joinCta: "Create Your Profile",
      tabOverview: "Overview",
      tabBadges: "Badges & Title",
      tabSettings: "Profile Settings",
      filterAll: "All",
      filterUnlocked: "Unlocked",
      filterLocked: "Locked",
      adminPanel: "Admin Panel",
      xpRemaining: "XP left",
      publicUrlPreview: "Public link:",
      adminRequiredError: "Admin access is required.",
      unlockedCountLabel: "Badges Unlocked",
      bordersTitle: "Animated Avatar Borders (GIF)",
      bordersSubtitle:
        "Click an unlocked border to equip it, or click a locked border to preview it live on your avatar.",
      previewingBorder: "Previewing locked border:",
      cancelPreview: "Exit Preview",
      borderEquipped: "Avatar border equipped",
      borderCleared: "Avatar border removed",
      borderLockedPreview: "Preview (Locked)",
      leaderboardLabel: "Leaderboard",
    },
    admin: {
      title: "XarrStreams Admin Dashboard",
      subtitle: "Manage users, viewer XP, admin roles, global XP logs, and system health.",
      backToProfile: "Back to Profile",
      refresh: "Refresh",
      kpiUsers: "Total Users",
      kpiActiveToday: "Active Today",
      kpiTotalXp: "Global Total XP",
      kpiSavedItems: "My List Items",
      tabUsers: "Users",
      tabActivity: "Global XP Activity",
      tabSystem: "System Status",
      searchPlaceholder: "Search name, email, or @username...",
      adjustXp: "Adjust XP",
      adjustXpDesc: "Add or deduct user XP manually with an audit reason.",
      xpDeltaLabel: "XP Delta",
      reasonLabel: "Reason",
      applyXp: "Apply XP",
      makeAdmin: "Make Admin",
      revokeAdmin: "Revoke Admin",
      deleteUser: "Delete",
      confirmDeleteTitle: "Delete User Account",
      confirmDeleteDesc: "This permanently deletes this user profile, XP history, My List, and watch progress.",
      cancel: "Cancel",
      systemHealthy: "Connected",
      systemMissing: "Not Configured",
      noUsersFound: "No matching users found.",
      noActivity: "No XP activity recorded yet.",
      roleAdmin: "Admin",
      roleUser: "User",
      publicLabel: "Public",
      privateLabel: "Private",
      updatedSuccess: "User updated",
      deletedSuccess: "User deleted",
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

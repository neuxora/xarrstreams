# UI/UX Design System (Anti-AI-Slop Edition)

Panduan desain untuk membangun XarrStreams, platform streaming bergaya [7Movies](https://7movies.ws) yang terasa seperti produk OTT editorial kelas produksi — tajam, tenang, cepat, dan bebas dari ciri khas *AI slop*.

---

## 1. Manifesto Anti-AI-Slop (Wajib Dipatuhi)

1. **NO Generic AI Gradients:** Dilarang menggunakan gradien ungu-biru neon, latar belakang mesh/aurora mencolok, atau teks bergradien pelangi. Gunakan permukaan gelap netral (`zinc` / `obsidian`) dengan 1 warna aksen tunggal.
2. **NO Over-Glowing Cards:** Jangan beri `shadow-rose-500/50` atau animated border pada semua kartu. [Magic UI](https://github.com/magicuidesign/magicui) (`BorderBeam` / `ShineBorder`) **hanya boleh** muncul di maksimal 1 titik fokus (misal tombol **Play** di Hero atau kartu `#1` Top 10).
3. **Real Primitives, Not Div Soup:** Semua modal, drawer, tab, select, dan tooltip wajib memakai [Radix UI](https://github.com/radix-ui/primitives) melalui [shadcn/ui](https://github.com/shadcn-ui/ui) + [Floating UI](https://github.com/floating-ui/floating-ui), bukan `<div>` klik-able tanpa keyboard support.
4. **Restrained Spring Physics:** Gunakan [Motion](https://github.com/motiondivision/motion) dengan kurva spring ketat dan cepat (`stiffness: 380, damping: 30`) — bukan animasi lambat atau memantul berlebihan. Wajib hormati `prefers-reduced-motion`.
5. **Poster-First Visual Hierarchy:** Poster dan backdrop film adalah warna utama halaman. UI chrome (navbar, border, badge, tombol sekunder) harus tetap netral agar tidak bertabrakan dengan warna poster.
6. **Strict Spacing & Alignment:** Gunakan kelipatan `4px`/`8px` konsisten (`gap-3`, `gap-4`, `gap-6`, `py-8`). Semua kartu dalam satu baris wajib memiliki rasio aspek (`aspect-[2/3]`) dan tinggi blok teks yang identik.

---

## 2. Palet Warna (Design Tokens)

| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `--bg-canvas` | `#09090B` | Latar belakang utama halaman (`zinc-950`). |
| `--bg-surface` | `#121215` | Permukaan modal, drawer, command palette (`cmdk`), panel episode. |
| `--bg-elevated` | `#1E1E24` | Input, tombol sekunder, hover state, skeleton base. |
| `--border-hairline` | `rgba(255,255,255,0.08)` | Garis batas tipis 1px (hindari border tebal/kontras tinggi). |
| `--accent-primary` | `#E11D48` | Aksen tunggal: progress bar, active tab indicator, `brandColor` [VidRift](https://vidrift.net/docs#notes). |
| `--accent-hover` | `#F43F5E` | Hover state tombol aksen. |
| `--rating-gold` | `#FACC15` | Ikon bintang (`★`) rating. |
| `--text-primary` | `#FAFAFA` | Judul, heading, label aktif (kontras > 15:1 di `#09090B`). |
| `--text-muted` | `#A1A1AA` | Metadata (`2026 · Movie`), sinopsis, label sekunder (kontras > 7:1). |
| `--status-new` | `#10B981` | Pill kecil untuk `New episode` / `New release`. |

---

## 3. Tipografi & Ikonografi
* **UI & Body Font:** `Plus Jakarta Sans` (`@fontsource-variable/plus-jakarta-sans`, dimuat di `tanstack/styles.css`).
* **Display / Top 10 Rank Numerals:** `Space Grotesk` (tabular numerals `tabular-nums` agar angka rating, tahun, dan peringkat sejajar rapi).
* **Ikon ([Lucide](https://github.com/lucide-icons/lucide)):** Konsisten `size={16}` hingga `size={20}`, `strokeWidth={1.75}`. Jangan mencampur gaya ikon solid dan outline secara acak (kecuali ikon `Play` & `Star` yang boleh filled).

---

## 4. Spesifikasi Komponen Kunci

### 4.1 Floating Bottom Pill Dock (NO Hamburger / Strip 3) + Top Header + Command Palette ([cmdk](https://github.com/dip/cmdk))
* **DILARANG memakai menu hamburger (strip 3).** Gunakan **Floating Bottom Pill Dock** (kapsul kaca gelap `rounded-full bg-[#0B0E14]/88 backdrop-blur-xl border border-white/[0.14]` melayang di bawah tengah layar) dengan tombol aktif berada di dalam lingkaran solid putih hangat (`bg-[#F7F4EF] text-[#09090B]`), berisi ikon `Home`, `Movies` (`clapperboard`), `TV` (`tv`), `Anime` (`compass`), `My List` (`bookmark`), garis pemisah vertikal tipis (`w-px h-5 bg-white/15`), `Search` (`search` → `⌘K`), dan `Settings` (`settings`).
* Top header tetap minimal (logo **XarrStreams** + menu desktop opsional + pemicu `⌘K`), transparan di atas Hero dan beralih ke `bg-[#09090B]/85 backdrop-blur-md` saat scroll.
* Tombol pencarian di kanan menampilkan hint `<kbd>⌘K</kbd>`; saat ditekan membuka dialog `Command` (`cmdk`) dengan hasil real-time (poster mini + judul + tahun + rating + badge tipe).

### 4.2 Hero Banner
* Tinggi `68vh` (`min-h-[500px] max-h-[680px]`).
* Scrim 2 arah (bawah dan kiri) agar teks selalu mudah dibaca pada backdrop terang maupun gelap.
* CTA: Tombol **Play** (solid `#FAFAFA` teks `#09090B`, boleh memakai 1 border beam tipis dari Magic UI), tombol **More info** (`bg-white/10 backdrop-blur`), dan tombol ikon **+ My List** (memicu toast `Sonner`).

### 4.3 Swipeable Carousels ([Embla Carousel](https://github.com/davidjerleke/embla-carousel))
* Semua rak horizontal (`Top 10 Today`, `Trending now`, rak genre, rak platform) dibangun dengan `embla-carousel-react` (`dragFree: true`, `containScroll: "trimSnaps"`).
* Tombol panah kiri/kanan hanya muncul di desktop saat hover area rak, dengan gradient edge fade di sisi kanan/kiri.
* **Varian Top 10 Today:** Angka `01`–`10` berukuran besar (`Space Grotesk`, tipis/outline elegan) di sisi kiri bawah poster.

### 4.4 Kartu Media (`MediaCard`) + Hover Preview ([Floating UI](https://github.com/floating-ui/floating-ui))
* Rasio poster terkunci `aspect-[2/3]`, `rounded-xl overflow-hidden bg-[#121215]`.
* Hover menggunakan spring `Motion` halus (`scale: 1.03`, `y: -2`).
* Tooltip / quick-preview popover menggunakan `Floating UI` (`flip()`, `shift()`, `offset(8)`) dengan delay hover 300 ms agar tidak mengganggu saat scroll cepat.

### 4.5 Halaman Watch & Download Modal
* **Player Container:** `max-w-6xl mx-auto aspect-video rounded-xl overflow-hidden bg-black ring-1 ring-white/10`.
* **Action Bar:** Judul + info episode di kiri; tombol **Download** (membuka `Dialog` shadcn/Radix berisi iframe [Streamrip](https://streamrip.fun)), **My List**, dan **Share** di kanan.
* **Episode Selector:** Tab `Season` memakai Radix `Tabs` dengan indikator aktif `layoutId` dari `Motion`.

### 4.6 Halaman `My List` (`dnd kit` + `Recharts`)
* Daftar kartu dapat diurutkan ulang lewat drag handle (`GripVertical`) menggunakan `dnd kit` (`@dnd-kit/sortable`), tersimpan langsung ke `localStorage` disertai feedback `Sonner`.
* Panel statistik opsional menggunakan `Recharts` (Donut/Bar chart monokrom + aksen `#E11D48`, tanpa gridlines ramai) untuk ringkasan koleksi Movie/TV/Anime.

---

## 5. Cinema Editorial Upgrades (Wajib Diterapkan)

1. **Zero Top Navbar Bar (Full-Bleed Hero):** Hilangkan bar navigasi horizontal penuh di bagian atas agar Hero menyatu 100% sampai tepi atas layar. Cukup tempatkan logo **XarrStreams** mengambang di pojok kiri atas dan pill kecil `Search ⌘K` di pojok kanan atas. Seluruh navigasi utama (`Home`, `Movies`, `TV`, `Anime`, `My List`, `Search`, `Settings`) berada di **Floating Bottom Pill Dock** (tanpa hamburger strip 3).
2. **Hero Spotlight + Mini Thumbnail Switcher + Official Title Logo:** Tampilkan 3–5 *mini thumbnail switcher* di kanan bawah Hero untuk mengganti judul spotlight secara instan dengan transisi crossfade, dan prioritaskan *official title logo* dari endpoint TMDB `/images` (`logos`) di atas teks biasa.
3. **Ritme Rasio Kartu Campuran (`16:9` + `2:3`):** Gunakan kartu widescreen `16:9` untuk **Continue Watching** (dengan progress bar tipis + sisa durasi) dan **Airing Today** di `/anime`, lalu padukan dengan kartu poster `2:3` untuk **Top 10 Today** dan rak genre.
4. **Dynamic Ambient Cinema Glow di Watch Page:** Di belakang frame 16:9 player VidRift, pasang radial ambient glow sangat halus (`opacity: 0.2`, `blur-[110px]`) berdasarkan warna dominan backdrop judul aktif (bisa di-toggle ON/OFF dari modal `Settings` di dock).
5. **Quick Preview Glass Drawer (`More Info`):** Klik tombol **More Info** pada Hero atau ikon `i` pada kartu untuk membuka glass sheet (`backdrop-blur-2xl`) berisi backdrop, rating, badge kualitas (`4K HDR` / `SUB & DUB`), sinopsis, pemeran/studio, serta tombol langsung **Play**, **Download**, dan **My List** tanpa pindah halaman.

---

## 6. Prinsip Riset OTT 2026 & Anti-Slop Craft

1. **Artwork-First Surfaces:** Poster TMDB & AniList tampil *edge-to-edge* tanpa badge berlebihan yang menutupi gambar.
2. **Disiplin Warna Aksen (Anti *Excessive Accent Trap*):** Warna merah `#E11D48` **hanya dipakai untuk progress bar pemutaran, Continue Watching bar, dan titik indikator live**. Tombol CTA utama, state aktif Floating Bottom Pill Dock, dan filter aktif menggunakan kontras netral **putih hangat `#F7F4EF` di atas `#09090B`**.
3. **Nol Chrome Template AI:** Hindari eyebrow ALL-CAPS kecil di atas setiap judul, tambahkan *film grain* super halus (`opacity: 0.025`) dan *inner top specular highlight* (`inset 0 1px 0 rgba(255,255,255,0.08)`) pada permukaan kaca.
4. **Cold-Start Taste Picker & Rak Transparan:** Sediakan kartu *"Pilih hingga 3 genre favoritmu"* bagi pengguna baru untuk membentuk rak *"Karena kamu menyukai X & Y"*.
5. **Preconnect & ≥44px Tap Targets:** Pasang `<link rel="preconnect" href="https://embed.vidrift.net" />` & `https://image.tmdb.org` di `tanstack/routes/__root.tsx`, dan pastikan seluruh tombol mobile minimal `44×44px` dengan kontras WCAG 2.2 AA.

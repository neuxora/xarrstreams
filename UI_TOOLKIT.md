# UI/UX & QA Toolkit (17 Tools Anti-AI-Slop)

Peta pemakaian 17 tools dalam alur **Concept → Prototype → Assemble → Animate → Validate → Launch** agar desain konsisten, cepat, aksesibel, dan bebas dari gaya *AI slop*.

---

## Tahap 1 — Concept & Prototype

| # | Tool | Repositori / Sumber | Peran di Proyek Ini |
| :-: | :--- | :--- | :--- |
| 01 | **UI UX Pro Max** | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Acuan *design intelligence* (palet, tipografi, pola UX) sebelum mulai coding. |
| 02 | **Penpot** | `github.com/penpot/penpot` | Wireframe & prototipe klik-able (opsional untuk memvalidasi tata letak Hero, Watch Page, dan Download Modal sebelum implementasi). |

---

## Tahap 2 — Assemble (Primitives, Layout & Glyphs)

| # | Tool | Repositori / Sumber | Peran di Proyek Ini |
| :-: | :--- | :--- | :--- |
| 03 | **shadcn/ui** | [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | Komponen siap kustomisasi (`Button`, `Dialog`, `Sheet`, `Tabs`, `Select`, `Badge`, `Skeleton`, `Command`) yang dimiliki penuh di `src/components/ui/`. |
| 04 | **Radix UI** | [radix-ui/primitives](https://github.com/radix-ui/primitives) | Primitif aksesibel di balik shadcn/ui (fokus trap modal Download, navigasi keyboard tab Season/Episode, dropdown filter). |
| 05 | **Tailwind CSS** | [tailwindlabs/tailwindcss](https://github.com/tailwindlabs/tailwindcss) | Styling responsif berbasis design tokens (`@theme` / CSS variables). |
| 06 | **Lucide** | [lucide-icons/lucide](https://github.com/lucide-icons/lucide) | Satu keluarga ikon konsisten (`strokeWidth={1.75}`): Play, Download, Plus, Check, Search, GripVertical, Star, ExternalLink. |
| 09 | **Floating UI** | [floating-ui/floating-ui](https://github.com/floating-ui/floating-ui) | Penempatan presisi tooltip & hover preview card (anti terpotong tepi layar). |
| 10 | **cmdk** | [dip/cmdk](https://github.com/dip/cmdk) | Menu pencarian cepat global (`⌘K` / `Ctrl+K`) untuk cari Film, TV, dan Anime dari halaman mana saja. |
| 11 | **Sonner** | `github.com/emilkowalski/sonner` | Toast notifikasi minimalis untuk aksi *My List*, *Copy Link*, dan status error. |
| 12 | **Embla Carousel** | [davidjerleke/embla-carousel](https://github.com/davidjerleke/embla-carousel) | Seluruh rak horizontal (`Top 10 Today`, `Trending now`, rak genre) dengan gesture swipe mulus di mobile & tombol navigasi di desktop. |
| 13 | **dnd kit** | [dndkit.com](https://dndkit.com/) | Drag-and-reorder daftar prioritas tontonan di halaman `My List` (mouse, touch, dan keyboard). |
| 14 | **Recharts** | `github.com/recharts/recharts` | Grafik ringkas distribusi tontonan/genre pada tab statistik di `My List` (opsional, tampil bersih tanpa clutter). |

---

## Tahap 3 — Animate (Springs & Micro-Interactions)

| # | Tool | Repositori / Sumber | Peran di Proyek Ini |
| :-: | :--- | :--- | :--- |
| 07 | **Motion** | [motiondivision/motion](https://github.com/motiondivision/motion) | Transisi spring halus untuk hover kartu, perpindahan tab (`layoutId`), kemunculan modal, dan transisi rak (hormati `prefers-reduced-motion`). |
| 08 | **Magic UI** | [magicuidesign/magicui](https://github.com/magicuidesign/magicui) | Dipakai **sangat selektif** (maksimal 1–2 titik per halaman): misal `BorderBeam` tipis hanya pada tombol CTA Hero atau kartu peringkat `#1` di Top 10. **Dilarang** memasang efek glow/beam di semua kartu. |

---

## Tahap 4 — Validate & Launch (Audits & E2E)

| # | Tool | Repositori / Sumber | Peran di Proyek Ini |
| :-: | :--- | :--- | :--- |
| 15 | **Storybook** | `github.com/storybookjs/storybook` | Katalog komponen terisolasi untuk mengecek visual state (`default`, `hover`, `loading`, `empty`, `error`) tanpa harus hit API terus-menerus. |
| 16 | **axe-core** | [dequelabs/axe-core](https://github.com/dequelabs/axe-core) | Audit aksesibilitas otomatis (`@axe-core/playwright`) untuk kontras warna, label tombol, dan ARIA. |
| 17 | **Playwright** | `github.com/microsoft/playwright` | Pengujian E2E lintas browser (desktop & mobile) untuk memastikan search, embed player, modal download, dan My List berjalan mulus. |

---

## Perintah Instalasi Paket Utama (Referensi)

```bash
# Inisialisasi shadcn/ui (otomatis menyiapkan Tailwind, Radix, & Lucide)
npx shadcn@latest init
npx shadcn@latest add button dialog sheet tabs select badge skeleton command sonner tooltip

# Animasi, Carousel, Drag-and-Drop, Floating UI, & Chart
npm install motion embla-carousel-react @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities @floating-ui/react recharts zod drizzle-orm @neondatabase/serverless

# Dev & QA Tools (Validate & Launch)
npx storybook@latest init
npm install -D @playwright/test @axe-core/playwright drizzle-kit
```

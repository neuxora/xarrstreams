# AGENTS.md — Aturan & Guardrail untuk AI Coding Agent (XarrStreams)

Baca `PRD.md`, `DESIGN.md`, `UI_TOOLKIT.md`, `ARCHITECTURE.md`, `INTEGRATIONS.md`, dan `DATABASE_AND_DEPLOY.md` sebelum menulis kode.

---

## 1. Aturan Keras Integrasi Media (Non-Negotiable)

1. **DILARANG Menambahkan `sandbox` pada Iframe VidRift**
   - `<iframe>` ke `https://embed.vidrift.net` wajib **tanpa** atribut `sandbox`.
   - Wajib menyertakan `allowFullScreen`, `allow="autoplay; fullscreen"`, dan `referrerPolicy="strict-origin-when-cross-origin"`.
2. **DILARANG Melakukan `fetch()` ke `/embed/*` VidRift**
   - Hanya gunakan URL VidRift di atribut `src` iframe (request script ditolak `403`).
3. **Validasi Origin `postMessage`**
   - Setiap listener wajib memeriksa `if (event.origin !== "https://embed.vidrift.net") return;`.
4. **API Key TMDB Hanya di Server**
   - Dilarang memakai prefix `NEXT_PUBLIC_` untuk `TMDB_API_KEY`. Semua call TMDB wajib lewat Server Components atau `/api/*`.
5. **Validasi Zod & Rate Limiting di `/api/*`**
   - Seluruh query params dan request body pada Route Handlers (`/api/search`, `/api/discover`, `/api/my-list`, `/api/progress`) wajib divalidasi dengan `zod` (kembalikan `400 Bad Request` untuk input tidak valid).
   - Terapkan rate limiting ringan per IP pada endpoint proxy publik (`/api/search`, `/api/discover`) agar kuota Cloudflare Workers dan TMDB/AniList aman dari spam.
6. **Dynamic SEO & OpenGraph (`generateMetadata`)**
   - Setiap halaman detail (`/watch/movie/[id]`, `/watch/tv/[id]/[season]/[episode]`, `/watch/anime/[id]/[episode]`) wajib mengekspor `generateMetadata()` dengan judul dinamis, sinopsis ringkas, dan gambar `openGraph.images` / `twitter.images` dari TMDB atau AniList.
7. **Lazy-Load Iframe Streamrip**
   - Render `<iframe src="https://streamrip.fun/...">` **hanya** saat modal Download terbuka, selalu sertakan tombol fallback *"Buka di Tab Baru"*.

---

## 2. Aturan Keras Anti-AI-Slop UI/UX

1. **Gunakan Primitif Resmi:** Semua Dialog, Sheet, Tabs, Select, Command Palette, dan Tooltip wajib memakai [shadcn/ui](https://github.com/shadcn-ui/ui) ([Radix UI](https://github.com/radix-ui/primitives)) + [cmdk](https://github.com/dip/cmdk) + [Floating UI](https://github.com/floating-ui/floating-ui). Jangan membuat modal/dropdown manual dengan `<div>`.
2. **Carousel Wajib Pakai Embla:** Jangan membuat carousel kustom dengan `scrollLeft` manual yang patah-patah di mobile; gunakan [Embla Carousel](https://github.com/davidjerleke/embla-carousel).
3. **Larangan Efek Norak:** Jangan gunakan gradien ungu-biru neon, background aurora generik, atau animasi glow di seluruh kartu. Batasi komponen [Magic UI](https://github.com/magicuidesign/magicui) maksimal 1–2 elemen aksen per halaman.
4. **Animasi Terkendali ([Motion](https://github.com/motiondivision/motion)):** Gunakan spring yang cepat dan halus, dan wajib menghormati `prefers-reduced-motion` (`<MotionConfig reducedMotion="user">`).
5. **Feedback Lewat Sonner:** Jangan pakai `window.alert()` atau banner kaku; gunakan toast `Sonner` untuk konfirmasi aksi pengguna.
6. **Navigasi Floating Bottom Pill Dock (Tanpa Hamburger Strip 3):** Dilarang menggunakan tombol hamburger 3 garis untuk navigasi mobile/utama. Wajib menggunakan Floating Bottom Pill Dock bergaya kapsul kaca gelap (`rounded-full backdrop-blur-xl`) dengan indikator aktif lingkaran putih hangat (`#F7F4EF`) berisi `Home`, `Movies`, `TV`, `Anime`, `My List`, pemisah vertikal, `Search` (`⌘K`), dan `Settings`.
7. **SSR-Safe Client State:** Semua akses `localStorage`, `dnd kit`, dan `Recharts` wajib berada di `"use client"` component dan aman dari Next.js hydration error.

---

## 3. Aturan Infrastruktur & Deployment (Composio MCP)

* **Cloudflare Workers & Neon via Composio MCP:** Gunakan **Composio MCP** untuk seluruh operasi provisioning dan manajemen infrastruktur **Cloudflare Workers** (`xarrstreams` via `@opennextjs/cloudflare`, `wrangler.jsonc`, `open-next.config.ts`, secrets, custom domain, dan Workers Builds) serta **Neon** (pembuatan proyek/database, branch, dan pengambilan pooled `DATABASE_URL`).
* **Nama Brand / Proyek & Domain Produksi:** **`XarrStreams`** (gunakan pada navbar, title/SEO metadata, parameter `brand=XarrStreams` di VidRift, nama Worker `xarrstreams`, dan domain produksi `https://xarrstreams.neuxie.my.id`).

---

## 4. Referensi Agent Skills GitHub (Rekomendasi Proyek)

Pasang skill yang relevan ke folder `.claude/skills/`, `.agents/skills/`, atau `.github/skills/` sesuai IDE/agent yang digunakan. Prioritaskan **5–6 skill inti** terlebih dahulu agar jendela konteks agen tetap ringan dan fokus.

### Skill Inti (Prioritas Utama)
| Kategori | Skill / Repositori | Fokus Utama |
| :--- | :--- | :--- |
| **Modern Web Guide** | [`vercel-labs/agent-skills` (react-best-practices)](https://github.com/vercel-labs/agent-skills/blob/main/skills/react-best-practices/SKILL.md) | 40+ aturan performa React & Next.js (App Router, caching, data fetching, ukuran bundle). |
| **Design (Components)** | [`shadcn-ui/ui` (skills/shadcn)](https://github.com/shadcn-ui/ui/blob/main/skills/shadcn/SKILL.md) | Konvensi resmi pembuatan & kustomisasi komponen shadcn/ui + Radix UI. |
| **Design (Anti-AI-Slop)** | [`anthropics/skills` (frontend-design)](https://github.com/anthropics/skills/blob/main/skills%2Ffrontend-design%2FSKILL.md) & [`nextlevelbuilder/ui-ux-pro-max-skill`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), & [`miqdadbadjuber/anti-slop`](https://github.com/miqdadbadjuber/anti-slop) | Menghindari pola generik AI, mengunci tipografi, palet warna, dan komposisi visual. |
| **Kualitas Kode** | [`addyosmani/agent-skills` (code-review-and-quality)](https://github.com/addyosmani/agent-skills/blob/main/skills/code-review-and-quality/SKILL.md) | Standar *code review* dan kualitas rekayasa siap produksi. |
| **Security** | [`OWASP/secure-agent-playbook`](https://github.com/OWASP/secure-agent-playbook) | Audit keamanan kode, CVE dependensi, dan pencegahan celah OWASP. |
| **Aksesibilitas** | [`dequelabs/axe-accessibility`](https://github.com/dequelabs/axe-accessibility) | Toolkit resmi Deque (`axe-core`) untuk memastikan kepatuhan aksesibilitas WCAG. |

### Skill Tambahan (Sesuai Fase Pengembangan)
| Kategori | Skill / Repositori | Kapan Dipakai |
| :--- | :--- | :--- |
| **Modern Web Guide** | [`vercel-labs/next-skills`](https://github.com/vercel-labs/next-skills) | Saat butuh panduan fitur Next.js yang selaras dengan versi framework terbaru. |
| **Kualitas Kode** | [`obra/superpowers` (requesting-code-review)](https://github.com/obra/superpowers/blob/main/skills/requesting-code-review/SKILL.md) & [`mattpocock/skills`](https://github.com/mattpocock/skills) | Saat memecah task besar, merapikan tipe TypeScript ketat, dan review diff kode. |
| **Security** | [`semgrep/agent-skills` (code-security)](https://github.com/semgrep/agent-skills/blob/main/skills/code-security/SKILL.md), [`addyosmani/agent-skills` (security-and-hardening)](https://github.com/addyosmani/agent-skills/blob/main/skills/security-and-hardening/SKILL.md), & [`cloudflare/security-audit-skill`](https://github.com/cloudflare/security-audit-skill) | Saat membangun Route Handlers (`/api/search`, `/api/discover`), validasi `postMessage`, dan audit pra-deploy. |
| **Integration** | [`addyosmani/agent-skills` (api-and-interface-design)](https://github.com/addyosmani/agent-skills/blob/main/skills/api-and-interface-design/SKILL.md) | Saat mendesain kontrak REST API internal untuk proxy TMDB & AniList. |
| **QA & Testing** | [`microsoft/playwright-cli` (SKILL.md)](https://github.com/microsoft/playwright-cli/blob/main/skills/playwright-cli/SKILL.md), [`fugazi/test-automation-skills-agents` (a11y-playwright-testing)](https://github.com/fugazi/test-automation-skills-agents/blob/main/skills/a11y-playwright-testing/SKILL.md), & [`playwright-e2e-testing`](https://github.com/fugazi/test-automation-skills-agents/blob/main/skills/playwright-e2e-testing/SKILL.md) | Saat menulis dan menjalankan pengujian E2E lintas browser, *request mocking*, dan audit WCAG 2.2 AA (`@axe-core/playwright`). |

---

## 5. Anti-Bug & Edge-Case Guardrails (Wajib Dicegah)

1. **Next.js 15+ Async `params` & `searchParams`:** Selalu `await params` dan `await searchParams` di seluruh `page.tsx`, `layout.tsx`, dan `generateMetadata()`.
2. **Nol Hydration Mismatch:**
   - Wajib berikan prop statis `id="xarrstreams-mylist-dnd"` pada `<DndContext>` (`dnd kit`) agar ID aria tidak berbeda antara SSR dan client.
   - Semua bacaan `localStorage` dan hitung mundur jadwal anime (`timeUntilAiring`) wajib dijalankan setelah mount (`useEffect`), bukan saat render SSR pertama.
3. **Null-Safe Gambar & Metadata:**
   - Cek `if (poster_path)` sebelum membentuk URL `https://image.tmdb.org/t/p/w500${poster_path}`; jangan pernah me-render string `...w500null`.
   - Untuk anime yang sedang tayang (*RELEASING*) di mana `episodes === null`, gunakan `nextAiringEpisode.episode - 1` sebagai jumlah episode tersedia.
4. **Anti Infinite-Loop pada `postMessage` VidRift:**
   - Kirim `vidrift:resume` **hanya sekali** per judul/episode saat iframe selesai dimuat.
   - Saat menerima `vidrift:episode`, perbarui URL dengan `window.history.replaceState` tanpa memaksa remount `<iframe>` (karena VidRift sudah mengganti episodenya di dalam iframe).
   - Throttle sinkronisasi `vidrift:progress` ke Neon Postgres (maks tiap 60 detik atau saat `vidrift:paused` / `vidrift:ended`, dan lewati jika selisih waktu `< 5` detik).
5. **Hemat Kuota Cloudflare Workers Free Tier:** Pertahankan `images.unoptimized: true` di `next.config.ts`, ISR 12–24 jam pada halaman katalog/detail, `Cloudflare-CDN-Cache-Control` + `public/_headers`, `<Link prefetch={false}>`, Smart Placement di `wrangler.jsonc`, serta fallback CORS AniList di browser jika request server-side diblokir WAF.

## 6. Checklist Verifikasi Wajib Sebelum Selesai

1. `npx tsc --noEmit` dan `npm run lint` lulus tanpa error.
2. `npm run build` sukses tanpa kebocoran `TMDB_API_KEY` ke client.
3. Komponen utama memiliki story di Storybook (`default`, `loading`, `empty`, `error`).
4. Playwright E2E + `@axe-core/playwright` lulus tanpa pelanggaran aksesibilitas *critical* atau *serious* pada halaman `/`, `/watch/movie/438631`, `/watch/tv/1399/1/1`, dan `/my-list`.

# Database & Deployment Guide: Cloudflare Workers + Neon (via Composio MCP)

Panduan mengintegrasikan **[Neon Serverless Postgres](https://neon.com/pricing)** (Free tier: 1 GB storage, 100 CU-hours/bulan, scale-to-zero) dengan **Drizzle ORM** dan men-deploy XarrStreams ke **Cloudflare Workers** (`https://xarrstreams.neuxie.my.id`) menggunakan **`@opennextjs/cloudflare`**, **Wrangler**, dan **Composio MCP**.

---

## 1. Catatan Infrastruktur & Akun (Composio MCP)

* **Hosting Produksi:** Cloudflare Workers (`xarrstreams`) dengan custom domain **`https://xarrstreams.neuxie.my.id`** melalui `@opennextjs/cloudflare` (`open-next.config.ts` & `wrangler.jsonc`).
* **Integrasi Agent:** Provisioning Worker, DNS/custom domain, build trigger GitHub, secret management, dan database **Neon** dikelola agent melalui **Composio MCP** (`cloudflare` dan `neon`).
* **Konfigurasi Wrangler:** `wrangler.jsonc` mengaktifkan `nodejs_compat`, `global_fetch_strictly_public`, Smart Placement (`placement.mode: "smart"`), dan `compatibility_date: "2026-01-01"`.

---

## 2. Strategi Hybrid State (Guest + Akun)

Agar pengunjung bisa langsung menonton tanpa dipaksa login:
* **Pengguna Tamu (Guest):** `My List` dan `Continue Watching` disimpan di browser `localStorage` (0 query ke Neon, hemat CU-hours).
* **Pengguna Login:** Saat pengguna masuk, data `localStorage` disinkronkan ke Neon Postgres melalui Next.js Route Handlers (`/api/my-list` dan `/api/progress`).

---

## 3. Instalasi Paket Database & Cloudflare

```bash
npm install drizzle-orm @neondatabase/serverless @opennextjs/cloudflare
npm install -D drizzle-kit wrangler
```

---

## 4. Skema Database (`src/db/schema.ts`)

```ts
import {
  pgTable,
  text,
  integer,
  real,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const myList = pgTable(
  "my_list",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mediaKey: text("media_key").notNull(), // "movie:438631" | "tv:1399" | "anime:16498"
    mediaId: integer("media_id").notNull(),
    mediaType: text("media_type").notNull(), // "movie" | "tv" | "anime"
    title: text("title").notNull(),
    posterPath: text("poster_path"),
    rating: real("rating").default(0).notNull(),
    year: text("year").default("").notNull(),
    genres: jsonb("genres").$type<string[]>().default([]).notNull(),
    position: integer("position").default(0).notNull(),
    addedAt: timestamp("added_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("my_list_user_media_idx").on(table.userId, table.mediaKey),
    index("my_list_user_pos_idx").on(table.userId, table.position),
  ]
);

export const continueWatching = pgTable(
  "continue_watching",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mediaKey: text("media_key").notNull(),
    mediaId: integer("media_id").notNull(),
    mediaType: text("media_type").notNull(),
    title: text("title").notNull(),
    backdropPath: text("backdrop_path"),
    season: integer("season"),
    episode: integer("episode"),
    currentTime: real("current_time").default(0).notNull(),
    duration: real("duration").default(0).notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("cw_user_media_idx").on(table.userId, table.mediaKey),
    index("cw_user_updated_idx").on(table.userId, table.updatedAt),
  ]
);
```

---

## 5. Koneksi Neon Serverless (`src/db/index.ts`)

```ts
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (
    !url ||
    url.includes("user:password@ep-xxxx") ||
    !url.startsWith("postgres")
  ) {
    return null;
  }
  const sql = neon(url);
  return drizzle(sql, { schema });
}
```

Dorong skema ke Neon:
```bash
npx drizzle-kit push
```

---

## 6. Optimasi Free Tier (Cloudflare Workers & Neon 100 CU-hours)

1. **Throttle Sinkronisasi `vidrift:progress`:** Simpan progres ke `localStorage` setiap update, tetapi kirim `POST /api/progress` ke Neon maksimal setiap **60 detik** (atau saat `pause`/`ended`), dan lewati sync jika selisih waktu `< 5 detik` dari sync terakhir.
2. **Gunakan Pooled Connection String (`-pooler`) & Smart Placement:** Driver `neon-http` dengan `-pooler` menghindari batas koneksi, sementara `placement: { mode: "smart" }` di `wrangler.jsonc` menjalankan Worker lebih dekat ke region Neon (`ap-southeast-1`).
3. **ISR 12–24 Jam & Client Filter:** Halaman `/`, `/anime`, `/upcoming`, `/movies`, `/tv`, dan `/discover` di-cache 12 jam (`revalidate = 43200`), sedangkan `/watch/movie/[id]`, `/person/[id]`, `/collection/[id]`, dan `/hub/[slug]` di-cache 12–24 jam tanpa membaca `searchParams` di server.
4. **CDN Cache & Static Assets Headers:** Seluruh API baca publik (`/api/discover`, `/api/search`, `/api/trailer`, `/api/recommendations`, `/api/random`, `/api/poster-proxy`) menyertakan `Cache-Control` dan `Cloudflare-CDN-Cache-Control`, sementara `public/_headers` memberi cache `immutable` 1 tahun untuk `/_next/static/*`.
5. **Matikan Link Prefetch & Batasi Bot:** `<Link prefetch={false}>` diterapkan di tautan navigasi/katalog agar tidak memicu burst invocation, dan `robots.ts` memblokir crawler pada `/api/`, `/watch/`, `/person/`, `/collection/`, `/my-list`, serta scraper AI.
6. **Fallback AniList CORS di Browser:** Karena `graphql.anilist.co` dapat menolak request server-side dari IP Cloudflare Workers/CI, komponen Anime melakukan fetch CORS langsung di browser hanya ketika data SSR kosong.

---

## 7. Alur Provisioning & Deploy (Cloudflare Workers + Neon via Composio MCP)

1. **Provisioning Neon via Composio MCP:**
   * Buat atau gunakan proyek database di Neon dan ambil **pooled connection string** (`-pooler`) sebagai `DATABASE_URL`.
   * Jalankan `npx drizzle-kit push` untuk memastikan tabel `users`, `my_list`, dan `continue_watching` tersedia.
2. **Konfigurasi & Deploy Cloudflare Workers (`xarrstreams`):**
   * Pastikan `open-next.config.ts`, `wrangler.jsonc`, dan `public/_headers` tersedia di branch `main`.
   * Hubungkan repositori GitHub ke Workers Builds dengan Build command `npm run cf:build` dan Deploy command `npx wrangler deploy`.
   * Simpan secret terenkripsi di Cloudflare Worker (`Settings -> Variables and Secrets` atau via Composio MCP):
     * `TMDB_API_KEY` (wajib, server-only tanpa prefix `NEXT_PUBLIC_`)
     * `DATABASE_URL` (pooled PostgreSQL URI dari Neon)
     * `AUTH_SECRET` (opsional jika fitur login aktif)
   * Variabel publik di `wrangler.jsonc`: `NEXT_PUBLIC_SITE_NAME`, `NEXT_PUBLIC_SITE_URL=https://xarrstreams.neuxie.my.id`, `NEXT_PUBLIC_BRAND_COLOR`, `NEXT_PUBLIC_DEFAULT_SUB`.
   * Custom domain `xarrstreams.neuxie.my.id` diarahkan langsung ke Worker `xarrstreams` via Cloudflare Workers Custom Domains.

# Database & Deployment Guide: Vercel + Neon (via Composio MCP)

Panduan lengkap mengintegrasikan **[Neon Serverless Postgres](https://neon.com/pricing)** (Free tier: 1 GB storage, 100 CU-hours/bulan, scale-to-zero) dengan **Drizzle ORM** dan deploy ke **[Vercel](https://vercel.com/pricing)** (Hobby tier) menggunakan **Composio MCP**.

---

## 1. Catatan Infrastruktur & Akun (Composio MCP)

* **Integrasi Agent:** Seluruh setup, provisioning, pengaturan environment variables, dan pengecekan status **Vercel** maupun **Neon** dilakukan oleh coding agent melalui **Composio MCP**.
* **Akun Vercel:** Wajib menggunakan koneksi akun **`xarr@neuxie.my.id`**. Sebelum membuat project atau mengubah env vars di Vercel, pastikan agent memverifikasi bahwa sesi Composio MCP Vercel terhubung ke akun tersebut.

---

## 2. Strategi Hybrid State (Guest + Akun)

Agar pengunjung bisa langsung menonton tanpa dipaksa login:
* **Pengguna Tamu (Guest):** `My List` dan `Continue Watching` disimpan di browser `localStorage` (0 query ke Neon, hemat CU-hours).
* **Pengguna Login:** Saat pengguna masuk (via Neon Managed Better Auth atau Auth.js), data `localStorage` di-merge ke Neon Postgres dan seluruh perubahan selanjutnya disinkronkan melalui Next.js Route Handlers (`/api/my-list` dan `/api/progress`).

---

## 3. Instalasi Paket Database

```bash
npm install drizzle-orm @neondatabase/serverless
npm install -D drizzle-kit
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
  id: text("id").primaryKey(), // ID dari provider Auth (Better Auth / Auth.js)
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
    position: integer("position").default(0).notNull(), // Urutan drag-and-reorder dnd kit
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
    mediaKey: text("media_key").notNull(), // "movie:438631" | "tv:1399" | "anime:16498"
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

const sql = neon(process.env.DATABASE_URL!);
export const db = drizzle(sql, { schema });
```

### Konfigurasi `drizzle.config.ts`
```ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
```

Dorong skema ke Neon:
```bash
npx drizzle-kit push
```

---

## 6. Tips Hemat Kuota Free Tier (Neon 100 CU-hours & Vercel Hobby)

1. **Throttle Sinkronisasi `vidrift:progress`:** Event `vidrift:progress` dikirim setiap 5 detik. Simpan ke `localStorage` setiap 5 detik, tetapi kirim `POST /api/progress` ke Neon hanya **setiap 30–60 detik** atau saat `vidrift:paused` / `vidrift:ended` agar compute Neon cepat kembali *scale-to-zero*.
2. **Gunakan Pooled Connection String:** Selalu pakai URL koneksi Neon yang mengandung `-pooler` di `DATABASE_URL` agar aman dari batas koneksi serverless Vercel.
3. **Cache Katalog di Next.js:** Pertahankan `next: { revalidate: 3600 }` untuk request TMDB & AniList supaya Vercel Function invocations tetap rendah.

---

## 7. Alur Provisioning & Deploy (via Composio MCP)

1. **Provisioning Neon via Composio MCP:**
   * Buat proyek database baru di Neon melalui Composio MCP dan ambil **pooled connection string** (`-pooler`) sebagai `DATABASE_URL`.
   * Jalankan `npx drizzle-kit push` (atau eksekusi migrasi SQL lewat Composio MCP Neon) untuk membuat tabel `users`, `my_list`, dan `continue_watching`.
2. **Setup & Deploy Vercel via Composio MCP (`xarr@neuxie.my.id`):**
   * Pastikan akun Vercel aktif di Composio MCP adalah **`xarr@neuxie.my.id`**.
   * Buat atau tautkan proyek Vercel ke repositori GitHub proyek ini.
   * Set Environment Variables via Composio MCP:
     * `TMDB_API_KEY` (wajib, server-only tanpa prefix `NEXT_PUBLIC_`)
     * `DATABASE_URL` (pooled PostgreSQL URI dari Neon)
     * `AUTH_SECRET` (jika fitur login aktif)
     * `NEXT_PUBLIC_SITE_NAME`, `NEXT_PUBLIC_BRAND_COLOR`, `NEXT_PUBLIC_DEFAULT_SUB`
   * Trigger deployment dan verifikasi build logs serta URL produksi melalui Composio MCP.

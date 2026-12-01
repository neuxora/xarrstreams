import type { MyListItem } from "@/types/media";
import {
  boolean,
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
  username: text("username").unique(),
  bio: text("bio").default("").notNull(),
  xp: integer("xp").default(0).notNull(),
  dailyXp: integer("daily_xp").default(0).notNull(),
  dailyXpDate: text("daily_xp_date").default("").notNull(),
  streakDays: integer("streak_days").default(0).notNull(),
  lastActiveDate: text("last_active_date").default("").notNull(),
  equippedBadge: text("equipped_badge"),
  equippedBorder: text("equipped_border"),
  unlockedBadges: jsonb("unlocked_badges").$type<string[]>().default([]).notNull(),
  role: text("role").default("user").notNull(),
  isPublic: boolean("is_public").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const xpEvents = pgTable(
  "xp_events",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(),
    amount: integer("amount").notNull(),
    label: text("label").default("").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("xp_events_user_created_idx").on(table.userId, table.createdAt)]
);

export const myList = pgTable(
  "my_list",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mediaKey: text("media_key").notNull(),
    mediaId: integer("media_id").notNull(),
    mediaType: text("media_type").notNull(),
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

export const watchDiary = pgTable(
  "watch_diary",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mediaKey: text("media_key").notNull(),
    mediaId: integer("media_id").notNull(),
    mediaType: text("media_type").notNull(),
    title: text("title").notNull(),
    posterPath: text("poster_path"),
    year: text("year").default("").notNull(),
    rating: integer("rating").default(5).notNull(),
    note: text("note").default("").notNull(),
    watchedAt: timestamp("watched_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("wd_user_media_idx").on(table.userId, table.mediaKey),
    index("wd_user_updated_idx").on(table.userId, table.updatedAt),
  ]
);

export const customPlaylists = pgTable(
  "custom_playlists",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    playlistId: text("playlist_id").notNull(),
    name: text("name").notNull(),
    description: text("description").default("").notNull(),
    items: jsonb("items").$type<MyListItem[]>().default([]).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("cp_user_playlist_idx").on(table.userId, table.playlistId),
    index("cp_user_updated_idx").on(table.userId, table.updatedAt),
  ]
);

export const mediaVotes = pgTable(
  "media_votes",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mediaKey: text("media_key").notNull(),
    vote: integer("vote").notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("mv_user_media_idx").on(table.userId, table.mediaKey),
    index("mv_media_idx").on(table.mediaKey),
  ]
);

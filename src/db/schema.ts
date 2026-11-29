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

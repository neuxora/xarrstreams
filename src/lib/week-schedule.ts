import type { AiringScheduleItem } from "@/types/media";

export interface ScheduleDay {
  date: Date;
  /** Urut jam tayang. */
  items: AiringScheduleItem[];
  /** Judul terpopuler hari itu. */
  lead: AiringScheduleItem | null;
}

/** Tengah malam lokal, `offset` hari dari `now`. Lewat kalender, jadi aman saat jam musim panas berganti. */
export function startOfLocalDay(now: Date, offset = 0): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
}

export function groupByLocalDay(
  items: AiringScheduleItem[],
  now: Date
): ScheduleDay[] {
  return Array.from({ length: 7 }, (_, offset) => {
    const date = startOfLocalDay(now, offset);
    const start = date.getTime() / 1000;
    const end = startOfLocalDay(now, offset + 1).getTime() / 1000;
    const dayItems = items
      .filter((item) => item.airingAt >= start && item.airingAt < end)
      .sort((a, b) => a.airingAt - b.airingAt);
    const lead = dayItems.reduce<AiringScheduleItem | null>(
      (best, item) => (!best || item.popularity > best.popularity ? item : best),
      null
    );
    return { date, items: dayItems, lead };
  });
}

/** `limit` judul terpopuler, tetap urut jam tayang. */
export function topByPopularity(
  items: AiringScheduleItem[],
  limit: number
): AiringScheduleItem[] {
  const keep = new Set(
    [...items].sort((a, b) => b.popularity - a.popularity).slice(0, limit)
  );
  return items.filter((item) => keep.has(item));
}

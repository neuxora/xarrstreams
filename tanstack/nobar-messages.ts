import { z } from "zod";
import { LIMITS, NOBAR_SERVERS, REACTIONS, type ClientMessage } from "../src/lib/nobar.ts";

const number = z.number().int().min(0).max(10_000);

const schema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("join"),
    name: z.string().trim().min(1).max(LIMITS.name),
    token: z.string().min(32).max(128).optional(),
    create: z
      .object({ mediaType: z.enum(["movie", "tv", "anime"]), id: z.number().int().positive() })
      .optional(),
  }),
  z.object({
    type: z.literal("state"),
    season: number,
    episode: number,
    playing: z.boolean(),
    position: z.number().min(0).max(86_400),
    server: z.enum(NOBAR_SERVERS).optional(),
  }),
  z.object({ type: z.literal("chat"), text: z.string().trim().min(1).max(LIMITS.chat) }),
  z.object({ type: z.literal("react"), emoji: z.enum(REACTIONS) }),
]);

/** Terpisah dari src/lib/nobar.ts supaya zod tidak ikut terunduh ke browser. */
export function parseClientMessage(raw: unknown): ClientMessage | null {
  if (typeof raw !== "string" || new TextEncoder().encode(raw).length > LIMITS.bytes) return null;
  try {
    return schema.safeParse(JSON.parse(raw)).data ?? null;
  } catch {
    return null;
  }
}

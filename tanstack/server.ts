import { createStartHandler, defaultRenderHandler } from "@tanstack/react-start/server";
import { backupAsset, type AssetBucket } from "./asset-backup";
import { withEdgeCache } from "./edge-cache";
import { NobarRoom, routeNobar, type RoomNamespace } from "./nobar-room";
import { translateSubtitle, type SubtitleBucket } from "./subtitle-translate";

// Render ke string, bukan stream: versi stream memanggil TextEncoder untuk tiap potongan atribut
// dan itu bagian terbesar CPU Worker. Semua data sudah ditunggu loader, jadi stream tidak dibutuhkan.
const handler = createStartHandler(defaultRenderHandler);

interface Env {
  CF_VERSION_METADATA?: { id: string };
  ASSET_BACKUP?: AssetBucket & SubtitleBucket;
  NINE_ROUTER_API_KEY?: string;
  SUBTITLE_AI_MODEL?: string;
  NEXT_CACHE_DO_QUEUE: RoomNamespace;
}

/**
 * Room nobar. Namanya sisa versi Next.js: kelas ini sudah terdaftar di Worker live, sedangkan kelas
 * baru butuh migrasi yang tidak bisa lewat `wrangler versions upload`. Lihat wrangler.jsonc.
 */
export class DOQueueHandler extends NobarRoom {}

const worker = {
  async fetch(request: Request, env: Env, ctx: { waitUntil(promise: Promise<unknown>): void }) {
    const nobar = routeNobar(request, env.NEXT_CACHE_DO_QUEUE);
    if (nobar) return nobar;
    const translated = await translateSubtitle(request, env);
    if (translated) return translated;
    const asset = await backupAsset(request, env.ASSET_BACKUP);
    if (asset) return asset;
    return withEdgeCache(
      request,
      env.CF_VERSION_METADATA?.id ?? "dev",
      (promise) => ctx.waitUntil(promise),
      (req) => handler(req)
    );
  },
};

export default worker;

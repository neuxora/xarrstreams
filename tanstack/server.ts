import { createStartHandler, defaultRenderHandler } from "@tanstack/react-start/server";
import { withEdgeCache } from "./edge-cache";

// Render ke string, bukan stream: versi stream memanggil TextEncoder untuk tiap potongan atribut
// dan itu bagian terbesar CPU Worker. Semua data sudah ditunggu loader, jadi stream tidak dibutuhkan.
const handler = createStartHandler(defaultRenderHandler);

interface Env {
  CF_VERSION_METADATA?: { id: string };
}

/** Kosong; hanya supaya rollback ke versi Next.js tetap bisa. Lihat wrangler.jsonc. */
export class DOQueueHandler {}

const worker = {
  fetch(request: Request, env: Env, ctx: { waitUntil(promise: Promise<unknown>): void }) {
    return withEdgeCache(
      request,
      env.CF_VERSION_METADATA?.id ?? "dev",
      (promise) => ctx.waitUntil(promise),
      (req) => handler(req)
    );
  },
};

export default worker;

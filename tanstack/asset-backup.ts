export interface AssetBucket {
  get(key: string): Promise<{ body: ReadableStream } | null>;
}

const TYPES: Record<string, string> = {
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  woff2: "font/woff2",
};

/**
 * Jawaban untuk /assets/* yang tidak ada di versi Worker ini, atau null bila alamatnya bukan berkas.
 *
 * Sesaat setelah rilis, sebagian server Cloudflare masih memakai versi lama, jadi halaman versi baru
 * bisa meminta berkasnya ke server yang belum punya. Satu berkas 404 membuat seluruh halaman galat.
 * Salinannya diunggah ke R2 oleh scripts/release.mjs sebelum versi itu tayang.
 */
export async function backupAsset(
  request: Request,
  bucket: AssetBucket | undefined
): Promise<Response | null> {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith("/assets/")) return null;

  const type = TYPES[pathname.match(/^\/assets\/[\w.-]+\.(js|css|woff2)$/)?.[1] ?? ""];
  const file = type ? await bucket?.get(pathname.slice(1)).catch(() => null) : null;
  if (!file) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return new Response(file.body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "X-Asset-Backup": "1",
    },
  });
}

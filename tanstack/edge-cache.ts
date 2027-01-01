type Handler = (request: Request) => Response | Promise<Response>;
type WaitUntil = (promise: Promise<unknown>) => void;

/** Umur cache dalam detik, atau null bila respons tidak boleh disimpan. */
export function cacheAge(headers: Headers) {
  const value = headers.get("Cloudflare-CDN-Cache-Control") ?? headers.get("Cache-Control") ?? "";
  const seconds = (name: string) => value.match(new RegExp(`(?:^|[\\s,])${name}=(\\d+)`))?.[1];
  const fresh = Number(seconds("s-maxage") ?? seconds("max-age") ?? 0);
  if (!fresh || /no-store|no-cache|private/.test(value)) return null;
  return { fresh, stale: Number(seconds("stale-while-revalidate") ?? 0) };
}

/**
 * Cache API, bukan Workers Cache: Workers Cache membuat setiap file JS/CSS dihitung ke kuota
 * 100.000 permintaan per hari. Hanya berfungsi di custom domain, tidak di workers.dev.
 * ponytail: isi cache terpisah per data center; pakai R2 kalau render ulang jadi terlalu sering.
 */
export async function withEdgeCache(
  request: Request,
  version: string,
  waitUntil: WaitUntil,
  handler: Handler
): Promise<Response> {
  if (request.method !== "GET") return handler(request);

  const cache = (caches as unknown as { default: Cache }).default;
  // Server function memberi format berbeda tanpa header ini, jadi keduanya tidak boleh berbagi entri.
  const serverFn = request.headers.get("x-tsr-serverfn") === "true" ? "fn" : "";
  const separator = request.url.includes("?") ? "&" : "?";
  const key = `${request.url}${separator}__edge=${version}${serverFn}`;

  const render = async () => {
    const response = await handler(request);
    const age = response.status === 200 ? cacheAge(response.headers) : null;
    if (age) {
      const copy = new Response(response.clone().body, response);
      copy.headers.set("X-Edge-Control", response.headers.get("Cache-Control") ?? "");
      copy.headers.set("X-Edge-Until", String(Date.now() + age.fresh * 1000));
      copy.headers.delete("Cloudflare-CDN-Cache-Control");
      copy.headers.set("Cache-Control", `public, max-age=${age.fresh + age.stale}`);
      waitUntil(cache.put(key, copy));
    }
    return response;
  };

  const hit = await cache.match(key);
  if (!hit) {
    const response = await render();
    const result = new Response(response.body, response);
    result.headers.set("X-Edge-Cache", "MISS");
    return result;
  }

  const stale = Number(hit.headers.get("X-Edge-Until")) < Date.now();
  // cancel() tidak ditunggu: pada body hasil clone ia baru selesai setelah kedua salinan dibatalkan.
  if (stale) waitUntil(render().then((response) => void response.body?.cancel()));
  const result = new Response(hit.body, hit);
  result.headers.set("Cache-Control", hit.headers.get("X-Edge-Control") ?? "");
  result.headers.set("X-Edge-Cache", stale ? "STALE" : "HIT");
  result.headers.delete("X-Edge-Control");
  result.headers.delete("X-Edge-Until");
  return result;
}

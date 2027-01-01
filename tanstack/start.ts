import { createMiddleware, createStart } from "@tanstack/react-start";
import { stripTracking } from "./tracking";

const HEADERS = {
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Content-Security-Policy":
    "frame-ancestors 'self'; frame-src 'self' https://embed.vidrift.net https://bingeapi.st https://bingeapi.com https://vidly.pro https://1337embed.wtf https://megaplay.buzz https://vidtube.site https://streamrip.fun https://www.youtube-nocookie.com https://www.youtube.com;",
};

const responseHeaders = createMiddleware().server(async ({ next }) => {
  const result = await next();
  const { headers } = result.response;
  for (const [name, value] of Object.entries(HEADERS)) headers.set(name, value);
  // Tanpa header ini Workers Cache menyimpan respons 200 selama 2 jam, termasuk /api/random.
  if (!headers.has("Cache-Control")) headers.set("Cache-Control", "no-store");
  return result;
});

/** Query ikut menjadi kunci Workers Cache, jadi setiap ?fbclid=... akan merender halaman dari awal. */
const cleanUrl = createMiddleware().server(({ next, request }) => {
  const location = request.method === "GET" ? stripTracking(request.url) : null;
  if (!location) return next();
  return new Response(null, {
    status: 302,
    headers: { Location: location, "Cache-Control": "no-store" },
  });
});

export const startInstance = createStart(() => ({
  requestMiddleware: [cleanUrl, responseHeaders],
}));

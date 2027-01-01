import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/app/api/random/route";

export const Route = createFileRoute("/api/random")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const response = await GET(request);
        // Cache di edge-cache.ts mematuhi s-maxage milik route ini, jadi tombol acak akan mengulang judul yang sama.
        response.headers.delete("Cloudflare-CDN-Cache-Control");
        response.headers.set("Cache-Control", "no-store");
        return response;
      },
    },
  },
});

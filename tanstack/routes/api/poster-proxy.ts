import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/app/api/poster-proxy/route";

export const Route = createFileRoute("/api/poster-proxy")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

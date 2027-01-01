import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/api/poster-proxy";

export const Route = createFileRoute("/api/poster-proxy")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

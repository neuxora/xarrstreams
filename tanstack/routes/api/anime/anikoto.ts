import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/api/anime/anikoto";

export const Route = createFileRoute("/api/anime/anikoto")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

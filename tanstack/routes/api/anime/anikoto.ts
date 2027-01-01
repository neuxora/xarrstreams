import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/app/api/anime/anikoto/route";

export const Route = createFileRoute("/api/anime/anikoto")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

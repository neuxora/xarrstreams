import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/api/subtitles/search";

export const Route = createFileRoute("/api/subtitles/search")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/app/api/subtitles/search/route";

export const Route = createFileRoute("/api/subtitles/search")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

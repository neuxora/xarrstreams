import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/app/api/subtitles/fetch/route";

export const Route = createFileRoute("/api/subtitles/fetch")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

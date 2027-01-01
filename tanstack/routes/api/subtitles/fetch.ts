import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/api/subtitles/fetch";

export const Route = createFileRoute("/api/subtitles/fetch")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

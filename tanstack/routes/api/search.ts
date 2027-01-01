import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/app/api/search/route";

export const Route = createFileRoute("/api/search")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/api/search";

export const Route = createFileRoute("/api/search")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

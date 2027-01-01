import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/api/discover";

export const Route = createFileRoute("/api/discover")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/api/recommendations";

export const Route = createFileRoute("/api/recommendations")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

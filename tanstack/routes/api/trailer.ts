import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/api/trailer";

export const Route = createFileRoute("/api/trailer")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

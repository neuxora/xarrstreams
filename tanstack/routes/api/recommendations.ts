import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/app/api/recommendations/route";

export const Route = createFileRoute("/api/recommendations")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

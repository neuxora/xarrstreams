import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/app/api/discover/route";

export const Route = createFileRoute("/api/discover")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

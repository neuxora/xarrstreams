import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/api/preview";

export const Route = createFileRoute("/api/preview")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

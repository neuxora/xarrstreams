import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/app/api/trailer/route";

export const Route = createFileRoute("/api/trailer")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

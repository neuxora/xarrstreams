import { createFileRoute } from "@tanstack/react-router";
import { GET } from "@/app/api/preview/route";

export const Route = createFileRoute("/api/preview")({
  server: { handlers: { GET: ({ request }) => GET(request) } },
});

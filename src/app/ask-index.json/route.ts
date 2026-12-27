import { buildIndex } from "@/lib/ask-index";

// Generated once at build time.
export const dynamic = "force-static";

export function GET() {
  return Response.json(buildIndex());
}

import { createHash } from "node:crypto";
import { handleChat } from "@/lib/chat-service";

export const maxDuration = 60;

export async function POST(request: Request) {
  // On Vercel this header holds the visitor's real address.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const clientHash = createHash("sha256").update(ip).digest("hex");

  const input = await request.json().catch(() => null);
  const { status, body } = await handleChat(input, clientHash);
  return Response.json(body, { status });
}

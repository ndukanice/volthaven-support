import { handleChat } from "@/lib/chat-service";
import { clientHash } from "@/lib/client-hash";

export const maxDuration = 60;

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  const { status, body } = await handleChat(input, clientHash(request.headers));
  return Response.json(body, { status });
}

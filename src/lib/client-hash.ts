import { createHash } from "node:crypto";

// A scrambled IP address: enough to count requests, without storing the address.
export function clientHash(headers: Headers) {
  // On Vercel this header holds the visitor's real address.
  const ip = headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  return createHash("sha256").update(ip).digest("hex");
}

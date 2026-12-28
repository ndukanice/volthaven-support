// One shared database connection pool. Server code only.
import postgres from "postgres";

let client: postgres.Sql | undefined;

export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return (client ??= postgres(url, { max: 5, prepare: false }) /* suits Neon pooling */);
}

export async function closeDb() {
  await client?.end();
  client = undefined;
}

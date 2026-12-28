// Wipes the database and rebuilds it from db/migrations and db/seed.sql.
import { readdirSync, readFileSync } from "node:fs";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set (see .env.example)");

// Guardrail: wiping an online database must be asked for on purpose.
const host = new URL(url).hostname;
const isLocal = host === "localhost" || host === "127.0.0.1";
if (!isLocal && !process.argv.includes("--allow-remote")) {
  console.error(`Refusing to wipe ${host}. Add --allow-remote if you mean it.`);
  process.exit(1);
}

const sql = postgres(url, { max: 1, onnotice: () => {} });
const files = [
  ...readdirSync("db/migrations").sort().map((name) => `db/migrations/${name}`),
  "db/seed.sql",
];

try {
  // One transaction: either everything is rebuilt, or nothing changes.
  await sql.begin(async (tx) => {
    await tx.unsafe("drop schema public cascade; create schema public;");
    for (const file of files) {
      await tx.unsafe(readFileSync(file, "utf8"));
      console.log(`ran ${file}`);
    }
  });
} finally {
  await sql.end();
}

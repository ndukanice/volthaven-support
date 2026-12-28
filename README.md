# VoltHaven support agent

An AI customer support agent for a **fictional** Lagos gadget shop. It answers
from the shop's FAQ, checks orders, opens tickets and hands chats to a person.

## Features
- **Demo sign-in:** pick a sample customer; the server fixes who you are for the
  chat (for show only, there is no password)
- **Retrieval (RAG):** Gemini embeddings and pgvector search over the FAQ
- **Tool use:** FAQ search, order lookup, ticket creation, human handoff
- **Guardrails enforced in code:** order number and email must both match, lookups
  lock after three failures, ticket and message limits, card numbers removed
- **Embeddable widget:** one `<script src=".../widget.js">` line
- **Admin dashboard:** admin and viewer roles, FAQ editor, chat logs, queue
- **Testing:** unit, database and browser tests in CI, plus evals of the model

Built with Next.js, TypeScript, Tailwind, the Vercel AI SDK and Postgres.

## How a message is handled
1. The browser sends the new message and a chat ID. History stays on the server.
2. The agent ([src/lib/agent.ts](src/lib/agent.ts)) lets the model choose a tool.
3. The code in [src/lib/tools.ts](src/lib/tools.ts) decides what is allowed.
4. The reply and new history are saved.

## Run it locally
Needs Node 24, Docker and a free [Gemini key](https://aistudio.google.com/apikey).

```sh
npm install
cp .env.example .env.local   # then fill it in
npm run db:start
npm run db:reset
npm run ingest
npm run dev
```

Shop: http://localhost:3000. Dashboard: http://localhost:3000/admin.

## Tests
| Command | What it checks | Needs |
| --- | --- | --- |
| `npm test` | Pure functions | nothing |
| `npm run test:db` | Guardrails, chat and admin rules | database |
| `npm run test:e2e` | Widget and dashboard in a browser | database |
| `npm run eval` | The model's behaviour and FAQ search | database, key |

## Limits
It is a demo. Customers and orders are invented, and order lookup by number and
email is weaker than a real sign-in.

## Put it online
1. Create a [Neon](https://neon.com) project and copy its pooled connection string.
2. Copy `.env.local` to `.env.cloud` and put that string in `DATABASE_URL`.
3. Create the tables and load the FAQ:
   ```sh
   node --env-file=.env.cloud scripts/db-reset.ts --allow-remote
   node --env-file=.env.cloud scripts/ingest.ts
   ```
4. Import the repository into Vercel and add `DATABASE_URL`,
   `GOOGLE_GENERATIVE_AI_API_KEY`, `ADMIN_PASSWORD`, `VIEWER_PASSWORD` and
   `SESSION_SECRET`. Use new passwords and a new secret, not your local ones.

The reset command **erases** the database. Run it only for first setup.

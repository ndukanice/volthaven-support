// npm run chat: talk to the agent in the terminal. Tool calls are shown in grey.
import { createInterface } from "node:readline";
import type { ModelMessage } from "ai";
import { runAgent } from "../src/lib/agent.ts";
import { closeDb } from "../src/lib/db.ts";
import { newSession } from "../src/lib/tools.ts";

const session = newSession();
const messages: ModelMessage[] = [];
const rl = createInterface({ input: process.stdin, output: process.stdout, prompt: "You: " });

let closed = false; // input can end while we are still replying
rl.on("close", () => (closed = true));

console.log('VoltHaven support. Type "exit" to leave.\n');
rl.prompt();

for await (const line of rl) {
  const text = line.trim().slice(0, 500);
  if (text === "exit") break;
  if (text) {
    messages.push({ role: "user", content: text });
    try {
      const reply = await runAgent(messages, session);
      for (const call of reply.toolCalls) {
        console.log(`\x1b[90m  tool ${call.toolName} ${JSON.stringify(call.input)}\x1b[0m`);
      }
      console.log(`Bot: ${reply.text}\n`);
      messages.push(...reply.newMessages);
    } catch (error) {
      messages.pop();
      console.error("The AI is unavailable right now:", (error as Error).message);
    }
  }
  if (!closed) rl.prompt();
}

rl.close();
await closeDb();

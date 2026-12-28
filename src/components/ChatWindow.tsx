"use client";

import { DEMO_USER_IDS, DEMO_USERS, type DemoUserId } from "@/lib/demo-users";
import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";

type Line = { from: "you" | "bot" | "error"; text: string };

const GREETING: Line = {
  from: "bot",
  text: "Hi! I can answer questions about VoltHaven, check an order or pass you to a person.",
};

const never = () => () => {};

export function ChatWindow() {
  // False until the page's scripts are running. Text typed before then is lost.
  const ready = useSyncExternalStore(never, () => true, () => false);
  const [lines, setLines] = useState<Line[]>([GREETING]);
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [user, setUser] = useState<DemoUserId | "">("");
  const conversationId = useRef<string | undefined>(undefined);
  const end = useRef<HTMLDivElement>(null);

  // Braces matter: an effect must not return what scrollIntoView returns.
  useEffect(() => {
    end.current?.scrollIntoView();
  }, [lines, waiting]);

  const add = (line: Line) => setLines((old) => [...old, line]);

  // A different person means a new chat, so nothing carries over.
  function signIn(next: DemoUserId | "") {
    setUser(next);
    conversationId.current = undefined;
    setLines(
      next
        ? [{ from: "bot", text: `Hi ${DEMO_USERS[next].name.split(" ")[0]}! Ask me about your orders.` }]
        : [GREETING],
    );
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const message = text.trim();
    if (!message || waiting) return;
    setText("");
    setWaiting(true);
    add({ from: "you", text: message });
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          conversationId: conversationId.current,
          demoUser: user || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) return add({ from: "error", text: data.error });
      conversationId.current = data.conversationId;
      add({ from: "bot", text: data.reply });
    } catch {
      add({ from: "error", text: "Could not reach the server. Check your connection." });
    } finally {
      setWaiting(false);
    }
  }

  const style = {
    you: "self-end rounded-br-sm bg-gradient-to-br from-violet-600 to-indigo-600 text-white",
    bot: "self-start rounded-bl-sm border border-violet-100 bg-white text-slate-800 shadow-sm",
    error: "self-start bg-red-50 text-red-800",
  };

  return (
    <div className="flex h-dvh flex-col bg-gradient-to-b from-violet-50 to-indigo-100 text-slate-900">
      <header className="bg-gradient-to-r from-indigo-900 to-violet-700 px-4 py-3 font-semibold text-white">
        VoltHaven support
      </header>
      <label className="flex items-center gap-2 border-b border-violet-200 bg-white px-3 py-2 text-xs text-slate-600">
        Demo sign-in
        <select
          value={user}
          disabled={!ready || waiting}
          onChange={(e) => signIn(e.target.value as DemoUserId | "")}
          className="rounded-md border border-violet-200 bg-white px-2 py-1 text-slate-900"
        >
          <option value="">Guest</option>
          {DEMO_USER_IDS.map((id) => (
            <option key={id} value={id}>{DEMO_USERS[id].name}</option>
          ))}
        </select>
        <span className="ml-auto">Sample data, no password</span>
      </label>
      <div role="log" aria-live="polite" className="flex flex-1 flex-col gap-2 overflow-y-auto p-3 text-sm">
        {lines.map((line, i) => (
          <p key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 ${style[line.from]}`}>
            {line.text}
          </p>
        ))}
        {waiting && <p className="self-start text-zinc-500">Typing…</p>}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-violet-200 bg-white p-3">
        <input
          aria-label="Your message"
          disabled={!ready}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          placeholder="Type your message"
          className="min-w-0 flex-1 rounded-full border border-violet-200 px-4 py-2 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-200"
        />
        <button
          disabled={waiting || !text.trim()}
          className="rounded-full bg-violet-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}

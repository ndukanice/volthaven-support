"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";

type Line = { from: "you" | "bot" | "error"; text: string };

const GREETING: Line = {
  from: "bot",
  text: "Hi! I can answer questions about VoltHaven, check an order or pass you to a person.",
};

export function ChatWindow() {
  const [lines, setLines] = useState<Line[]>([GREETING]);
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState(false);
  const conversationId = useRef<string | undefined>(undefined);
  const end = useRef<HTMLDivElement>(null);

  // Braces matter: an effect must not return what scrollIntoView returns.
  useEffect(() => {
    end.current?.scrollIntoView();
  }, [lines, waiting]);

  const add = (line: Line) => setLines((old) => [...old, line]);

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
        body: JSON.stringify({ message, conversationId: conversationId.current }),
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
    you: "self-end bg-emerald-700 text-white",
    bot: "self-start bg-zinc-100 text-zinc-900",
    error: "self-start bg-red-50 text-red-800",
  };

  return (
    <div className="flex h-dvh flex-col bg-white text-zinc-900">
      <header className="bg-emerald-800 px-4 py-3 font-semibold text-white">
        VoltHaven support
      </header>
      <div role="log" aria-live="polite" className="flex flex-1 flex-col gap-2 overflow-y-auto p-3 text-sm">
        {lines.map((line, i) => (
          <p key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 ${style[line.from]}`}>
            {line.text}
          </p>
        ))}
        {waiting && <p className="self-start text-zinc-500">Typing…</p>}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-zinc-200 p-3">
        <input
          aria-label="Your message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          placeholder="Type your message"
          className="min-w-0 flex-1 rounded-full border border-zinc-300 px-4 py-2 text-sm"
        />
        <button
          disabled={waiting || !text.trim()}
          className="rounded-full bg-emerald-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}

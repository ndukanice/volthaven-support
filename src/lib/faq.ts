// Turns the Markdown files in content/faq into one entry per question.
import { readdirSync, readFileSync } from "node:fs";

export type FaqEntry = {
  source: string; // file name
  topic: string; // the "# " heading
  question: string; // a "## " heading
  answer: string; // the text under it
};

export function parseFaq(source: string, markdown: string): FaqEntry[] {
  const [head, ...sections] = markdown.replace(/\r\n/g, "\n").split(/^## /m);
  const topic = head.match(/^# (.+)$/m)?.[1].trim();
  if (!topic) throw new Error(`${source}: missing a "# Topic" heading`);

  return sections.map((section) => {
    const [question, ...body] = section.split("\n");
    const answer = body.join("\n").trim();
    if (!answer) throw new Error(`${source}: "${question}" has no answer`);
    return { source, topic, question: question.trim(), answer };
  });
}

export function loadFaq(folder = "content/faq"): FaqEntry[] {
  return readdirSync(folder)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .flatMap((name) => parseFaq(name, readFileSync(`${folder}/${name}`, "utf8")));
}

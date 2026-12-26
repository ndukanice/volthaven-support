// Removes anything shaped like a card number before text is saved.
export const redact = (text: string) =>
  text.replace(/\b\d(?:[ -]?\d){12,18}\b/g, "[number removed]");

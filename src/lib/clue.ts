export type ClueSpan = { start: number; end: number };

/** Preserve the writer's spelling, spacing and punctuation. Skip unwieldy word pickers. */
export function clueSpans(text: string): ClueSpan[] {
  const spans: ClueSpan[] = [];
  for (const match of text.matchAll(/\S+/gu)) {
    const length = match[0].length;
    if (spans.length === 40 || length > 48) return [];
    spans.push({ start: match.index, end: match.index + length });
  }
  return spans.length < 2 ? [] : spans;
}

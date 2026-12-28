/** Real pilot messages, as published on the site after the study and after a person has checked each one. */
import { READERS, type CardId, type Method } from "./cards";
import type { Agreement, KeyedMessage, KeyedReply } from "./analysis";

export interface PublishedMessage { text: string; card: CardId; method: Method; hits: number }

/** Only messages with all three replies scored, so every comparison with the readers is fair. */
export function toPublish(messages: KeyedMessage[], replies: KeyedReply[], agreement: Agreement): PublishedMessage[] {
  return messages.flatMap((m) => {
    const scored = replies.filter((r) => r.message === m.id && agreement.final[r.id]);
    if (scored.length !== READERS) return [];
    return [{ text: m.text, card: m.card, method: m.method, hits: scored.filter((r) => agreement.final[r.id] === m.card).length }];
  });
}

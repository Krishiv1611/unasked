/** The printable pair activity. Same wrong answer, two different thoughts, and not about percentages. */
export const grapes = {
  problem: "Mia ate a third of her grapes. 12 are left. How many did she start with?",
  answer: "18",
  wrong: "36",
  cards: [
    { id: "A", thought: "You thought 12 was the number of grapes she ate, so you did 12 × 3 = 36.", listenFor: "Asks whether the 12 grapes were eaten or left." },
    { id: "B", thought: "You knew 12 were left. You thought you undo “a third” by multiplying by 3, so you did 12 × 3 = 36.", listenFor: "Asks what fraction of the grapes is still there." },
  ],
} as const;

export const tank = {
  problem: "A tank is three-quarters full. It has 45 litres in it. How much does it hold when it’s full?",
  thought: "You did 45 × ¾. It didn’t work, and you don’t see why.",
  answer: "60",
  listenFor: "Asks what the 45 litres is three-quarters of.",
} as const;

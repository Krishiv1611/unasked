/**
 * The one worked lesson. Every example here was written by the team.
 * A maths teacher checked them: see REVIEW below, shown on the About page.
 */

export interface Step {
  n: number;
  text: string;
}

export interface Lesson {
  id: string;
  problem: string;
  steps: Step[];
  /** The last line, kept back until someone asks for it. */
  lastLine: Step;
  /** Must never appear in anything we suggest a student sends. */
  answer: string;
}

export interface Example {
  id: string;
  /** What is on the paper. */
  working: string;
  /** Steps where a student might recognise this thought. */
  steps: number[];
  /** First person, ready to edit. */
  thought: string;
  ask: string;
  /** How the scripted student texts it in the opening. */
  texted: string;
  /** A first reply that helps with this thought: a question, never the answer. */
  reply: string;
  /** A matching entry in a published list, or null when it is only our guess. */
  source: { id: number; name: string } | null;
}

export const SOURCE_LIST = { name: "Eedi Misconceptions Graph", url: "https://huggingface.co/datasets/Eedi/Eedi-Misconceptions-Graph", licence: "CC BY 4.0" };

export const jacket: Lesson = {
  id: "jacket",
  problem: "A jacket is 25% off and now costs $60. What was the original price?",
  steps: [
    { n: 1, text: "Let x be the original price." },
    { n: 2, text: "The customer pays 75% of that price." },
    { n: 3, text: "0.75x = 60" },
    { n: 4, text: "x = 60 ÷ 0.75" },
  ],
  lastLine: { n: 5, text: "x = 80, so it was $80." },
  answer: "80",
};

/** The first two lead the opening: same answer, same step, different thought. */
export const examples: Example[] = [
  {
    id: "quarter-back",
    working: "60 + ¼ of 60 = 75",
    steps: [1, 2],
    thought: "I put a quarter of the $60 back on.",
    ask: "Why doesn't that undo the sale?",
    texted: "i added a quarter of the $60 to put the discount back.",
    reply: "When you added a quarter back, which price was it a quarter of?",
    source: { id: 17160, name: "Believes that they can reverse a percentage increase by decreasing the new value by the same percentage, and vice versa" },
  },
  {
    id: "percent-as-dollars",
    working: "100% − 25% = 75% → $75",
    steps: [2, 3],
    thought: "I got the percent that's left and thought that number was the price in dollars.",
    ask: "What does it describe?",
    texted: "i thought the 75% left meant the price was $75.",
    reply: "You’ve got 75% left. 75% of what?",
    source: null,
  },
  {
    id: "sixty-is-original",
    working: "60 − 15 = 45",
    steps: [1, 2],
    thought: "I thought $60 was the price before the sale, so I took the discount off it.",
    ask: "How can I tell which price the $60 is?",
    texted: "i thought 60 was the price before the sale. how can i tell which price it is?",
    reply: "If you bought it today, would you pay $60, or less than $60?",
    source: { id: 19353, name: "Confuses sale price with original price" },
  },
  {
    id: "sixty-is-saving",
    working: "60 × 4 = 240",
    steps: [2, 3],
    thought: "I thought $60 was the amount taken off.",
    ask: "Where does the question say what the $60 is?",
    texted: "i thought 60 was how much they took off. where does it say what it is?",
    reply: "Read the first sentence again: does $60 come after “costs” or after “off”?",
    source: null,
  },
  {
    id: "twenty-five-dollars",
    working: "60 + 25 = 85",
    steps: [2],
    thought: "I thought 25% off just means $25 off.",
    ask: "What does it mean if it isn't dollars?",
    texted: "i thought 25% off just means $25 off. what does it mean if its not dollars?",
    reply: "Would a $20 jacket be $25 cheaper too?",
    source: { id: 26101, name: "Believes calculating the original amount after a percentage change means adding/subtracting the percentage itself as an integer from the new amount" },
  },
  {
    id: "subtract-to-undo",
    working: "60 − 0.75 = 59.25",
    steps: [4],
    thought: "I tried taking 0.75 away to get x on its own.",
    ask: "Why does this step divide instead?",
    texted: "i tried taking 0.75 away to get x on its own. why does it divide instead?",
    reply: "In 0.75x, is the 0.75 added to x or doing something else to it?",
    source: { id: 16865, name: "Thinks the inverse of multiplication is subtraction" },
  },
];

export const leadPair = [examples[0]!, examples[1]!] as const;
export const otherExamples = examples.slice(2);

/** What both students in the opening actually sent. */
export const sharedMessage = "i got $75. im stuck on step 2. can i get a hint?";
export const sharedStep = 2;

export function examplesForStep(place: number | "unsure" | null): Example[] {
  if (place === null) return [];
  if (place === "unsure") return examples;
  return examples.filter((e) => e.steps.includes(place));
}

export const REVIEW = {
  writtenBy: "the Unasked team, with help from an AI assistant",
  checkedByTeacher: "a maths teacher" as string | null,
};

/** The last try: a different problem with no prompts. */
export const bag = {
  problem: "A bag has 20% extra and now weighs 600 g. What did it weigh before?",
  attempt: "You tried subtracting 20% of 600 g. It didn't work.",
  answer: "500",
};

/** The opening's cases. In each, two students give the same wrong answer at the same place, for different reasons. */
import { jacket, leadPair, sharedMessage, sharedStep } from "./lesson";

export interface CaseStudent {
  id: string;
  working: string;
  texted: string;
  /** What the drawing shows, in words. */
  pictured: string;
  reply: string;
  helps: string;
  /** Shown on this reply when the OTHER student wrote, so it describes that other student. */
  not: string;
}

export interface Case {
  id: string;
  tab: string;
  problem: string;
  lines: { n: number; text: string }[];
  lastLine: { n: number; text: string } | null;
  lit: number;
  code: boolean;
  message: string;
  students: readonly [CaseStudent, CaseStudent];
  /** The right answer, which nothing here may give away. */
  answer: RegExp;
}

const [quarter, percent] = leadPair;

export const cases: readonly Case[] = [
  {
    id: "jacket",
    tab: "Maths",
    problem: jacket.problem,
    lines: jacket.steps,
    lastLine: jacket.lastLine,
    lit: sharedStep,
    code: false,
    message: sharedMessage,
    students: [
      { id: quarter.id, working: quarter.working, texted: quarter.texted, pictured: "Adds a quarter of the sale price back on.", reply: quarter.reply, helps: "Helps now. It goes straight to the quarter.", not: "Not this time. This student never put a quarter back." },
      { id: percent.id, working: percent.working, texted: percent.texted, pictured: "Reads the 75% that’s left as $75.", reply: percent.reply, helps: "Helps now. It pulls the percent and the price apart.", not: "Not this time. This student never turned a percent into dollars." },
    ],
    answer: /(?<![\d.])80(?![\d%])/,
  },
  {
    id: "python",
    tab: "Coding",
    problem: "This Python code should add up 1, 2 and 3. It prints 3. Why?",
    lines: [
      { n: 1, text: "total = 0" },
      { n: 2, text: "for n in [1, 2, 3]:" },
      { n: 3, text: "    total = n" },
      { n: 4, text: "print(total)" },
    ],
    lastLine: null,
    lit: 3,
    code: true,
    message: "it prints 3 and i dont know why. im stuck on line 3. can i get a hint?",
    students: [
      { id: "equals-adds", working: "total = n adds n to what’s there", texted: "i thought total = n adds n to the total.", pictured: "Each n lands on top of the ones before it.", reply: "Just after n is 2, what do you think is stored in total?", helps: "Helps now. It checks what the equals sign does.", not: "Not this time. This student thinks there’s only one trip round the loop." },
      { id: "loop-once", working: "the loop goes straight to the last number", texted: "i thought the loop only runs for the last number.", pictured: "The loop jumps straight to the last number.", reply: "If you put print(n) inside the loop, how many lines would you see?", helps: "Helps now. It checks how many times the loop runs.", not: "Not this time. This student knows the loop visits every number." },
    ],
    answer: /\+=|total \+ n/,
  },
  {
    id: "ball",
    tab: "Physics",
    problem: "You throw a ball straight up. What is its acceleration at the very top?",
    lines: [
      { n: 1, text: "The ball leaves your hand, moving up." },
      { n: 2, text: "It slows down as it rises." },
      { n: 3, text: "At the very top, its speed is zero for an instant." },
      { n: 4, text: "It speeds up on the way down." },
    ],
    lastLine: { n: 5, text: "Acceleration is 9.8 m/s² downwards the whole way, even at the top." },
    lit: 3,
    code: false,
    message: "i got zero but its wrong. im stuck on line 3. can i get a hint?",
    students: [
      { id: "speed-is-acceleration", working: "speed = 0, so acceleration = 0", texted: "i thought if the speed is zero then the acceleration is zero too.", pictured: "Its speed is zero, so nothing is changing.", reply: "Is its velocity the same just before the top and just after it?", helps: "Helps now. Being still for an instant isn’t the same as not changing.", not: "Not this time. This student thinks two pushes are balancing out." },
      { id: "push-cancels", working: "push up = gravity down, so they cancel", texted: "i thought the push from my hand cancels out gravity at the top.", pictured: "The push from the hand is still holding gravity off.", reply: "Once the ball has left your hand, what is still pushing it up?", helps: "Helps now. It asks where the push is coming from.", not: "Not this time. This student never mentioned a push." },
    ],
    answer: /9\.8|downwards/,
  },
];

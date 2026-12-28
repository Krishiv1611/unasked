/**
 * A word check, not a judgement. It looks for signs of three parts in whatever the student wrote.
 * It cannot tell whether the maths, or the question, is any good, and the screen says so.
 */

export type PartId = "place" | "attempt" | "request";

export interface PartResult {
  id: PartId;
  found: boolean;
  /** Says they tried, but not what: "I tried something". */
  vague: boolean;
  /** Says honestly that they don't know yet: "I don't know where to start". Fine to send, but not a tick. */
  unsure: boolean;
  /** The sentence that triggered it, so the student can see why. */
  evidence: string | null;
}

/** What people do to a problem. Broad on purpose: missing a real attempt is worse than asking for one more detail. */
const DID =
  "tried|took|added|subtracted|removed|reduced|increased|decreased|lowered|raised|divided|multiplied|timesed|timsed|minused|plussed|halved|doubled|tripled|used|put|made|changed|moved|swapped|switched|flipped|cancell?ed|crossed|converted|worked|calculated|computed|found|set|plugged|subbed|substituted|" +
  "replaced|expanded|factored|factori[sz]ed|simplified|solved|squared|rooted|rounded|counted|drew|labell?ed|wrote|guessed|assumed|thought|believed|figured|expected|supposed|treated|turned|split|shared|combined|grouped|rearranged|isolated|compared|integrated|differentiated|measured|weighed|mixed|heated|" +
  "printed|renamed|declared|looped|picked|chose|started|ended|began|applied|estimated|copied|marked|joined|matched|sorted|translated|broke|cut|kept|mistook|confused|forgot|ignored|skipped";

const PATTERNS: Record<PartId, RegExp[]> = {
  // Most telling first: the sentence we quote back is the first pattern's match.
  place: [
    /\b(?:step|line)\s*\d+[^.?!\n]{0,16}\b(?:loses|lost|confuses|makes no sense)\b/i,
    /\b(?:stuck|lost|confused)\b[^.?!\n]{0,16}\b(?:step|line)\s*\d+/i,
    /\b(?:step|line)\s*\d+/i,
    /\bwhich (?:step|line|part|bit)\b/i,
    /\b(?:stuck|lost|confused|unsure|not sure)\s+(?:on|at|about|after|by|with|why|how|what|which|where|when)\b/i,
    /\b(?:do(?:n['’]?t| not)|can(?:['’]?t|not)) (?:get|see|understand|know|tell|follow)\s+(?:why|how|what|which|where|when)\b/i,
    /\b(?:follow|get|understand|fine|ok|okay|good)\b[^.?!\n]{0,24}\b(?:until|up to|except|apart from)\b/i,
  ],
  attempt: [
    /\b(?:i|we)(?:['’]?(?:ve|d|m|re))?\b[^.?!\n]{0,24}\b(?:tried|try|trying|thought|think|did|put|took|taking|added|adding|subtracted|subtracting|used|using|divided|multiplied|expected|guessed|read(?=[^.?!\n]*\bas\b)|assumed|figured|turned|wrote|treated|worked|times(?:ed)?|timesing|plus(?:sed)?|minus(?:ed)?|took|halved|halving|doubled|multiplying|dividing|made|changed|moved|swapped|cancell?ed|assumed|assume|figure|started)\b/i,
    new RegExp(`\\b(?:i|we)(?:['’]?(?:ve|d|m|re))?\\b[^.?!\\n]{0,24}\\b(?:${DID})\\b`, "i"),
    // Texts often drop the "I": "removed 20% and got 480".
    new RegExp(`^(?:(?:ok|okay|so|then|and|but|first|just|already|also|hey|hi|pls|for q?\\d+)[ ,]+)*(?:${DID})\\b`, "i"),
    // "i got 12 by adding the tops" says how. "i got 12" doesn't.
    /\b(?:got|get|gave|made)\b[^.?!\n]{0,30}\b(?:by|from|because|cos|cuz|coz|when i|after i|using)\b/i,
    /\bmy (?:idea|plan|thinking|working|method|guess|first step) (?:was|is)\b/i,
    // "I got the percent left" describes a move. "I got $75" only gives an answer.
    /\bi got (?!\D{0,2}\d|(?:zero|nothing|none|one|two|three|four|five|six|seven|eight|nine|ten)\b)[a-z]/i,
    /\bdo(?:n['’]?t| not) have my own idea\b/i,
    // "I divide by 4 and add" describes a move. "Why do we divide" asks about one.
    /(?<!\b(?:do|does|did|should|can|could|would|why|how|when) )\b(?:i|we) (?:just |then |first |always )?(?:divide|multiply|add|subtract|times|double|halve|put|use|take)\b/i,
    /^(?:adding|multiplying|dividing|subtracting|taking|doubling|halving|timesing|using)\b[^.?!\n]{0,40}\b(?:gave|gives|get|got|makes|made)\b/i,
    /\b(?:you|u) (?:just |have to |need to |should )?(?:divide|multiply|add|subtract|times|double|halve|put|use|take)\b[^.!\n]{0,40}\bright\?/i,
  ],
  request: [
    /\?/,
    /\b(?:can|could|would|will) (?:you|u|we|someone|anyone)\b/i,
    /\bhelp me\b/i,
    /\b(?:a )?hint\b/i,
    /\b(?:pls|plz|please)\b[^.?!\n]{0,14}\b(?:help|explain|tell|show)\b|\b(?:help|explain|tell|show)\b[^.?!\n]{0,10}\b(?:pls|plz|please)\b/i,
    // Texts often skip the question mark: "why do we divide and not times".
    /^(?:but |so |and |ok |idk |also )?(?:why|how come|how do|how does|how can|how is|how are|what do|what does|what is|what are|which|where|when do|is it|is that|does|should)\b/i,
    /\b(?:do(?:n['’]?t| not)|can(?:['’]?t|not)) (?:get|see|understand|know) (?:why|how)\b/i,
  ],
};

/** Words that say someone tried without saying what they did. */
const HOLLOW = new Set(
  ("google googled googling search searched searching youtube online need needs needed one ones hint hints wont hour hours minute minutes min mins day days week ages time homework hw question questions exercise answer answers explain explained understand understood solve solving solved watched watch video videos notes teacher class book again bro guys anyone someone somebody hand check tell show see look looked looking due today tomorrow tonight test exam quick hello hey hi thanks thank really honestly literally kinda super too he she who does doing done keep keeps kept keeps like were your youre whats whole over bunch times twice once feel feels believe suppose supposed marked said brain dumb stupid sorry urgent asap by a an and any anything as at be been but can cant couldnt did didnt do doesnt dont dunno clue everything few for get getting give going good got had hard have help how i idea ideas idk im in is isnt it its ive just know " +
    "like loads lots many maths math me my no not of ok okay on or none nope nah part please problem question really right same so some something still stuck stuff that the them then there these they thing things " +
    "think thinking this though thought to tried tries try trying used using very was wasnt way ways well went what when which why will with work worked working works wrong yet you your best lot bit " +
    "again also because before after all about up step line horrible awful bad confusing difficult impossible failed fail nothing made make makes sense started start wanted figure figured out assumed assume guessed guess expected").split(" "),
);

/** Drops the words that look like a part but say the opposite: "I haven't tried", "what you did", "I understand step 2". */
function claimed(id: PartId, sentence: string): string {
  if (id === "attempt") {
    return sentence
      .replace(/\b(?:have|has|had|did|do|could)(?:n['’]?t| not)\s+(?:\w+\s+)?(?:tried|try|started|start)\b|\bnever\s+(?:even\s+|really\s+)?(?:tried|started)\b/gi, " ")
      // "I think it's 45" gives an answer, not a thought about the maths.
      .replace(/\bi (?:think|guess|got)\s+(?:that\s+)?(?:(?:the|my)\s+)?(?:answer\s+)?(?:it\s+is|it['’]?s|is|was)\s+\S+\s*[.?!]*$/i, " ")
      .replace(/\bdo(?:n['’]?t| not) think\b/gi, " ")
      .replace(/\b(?:you|u|they|he|she)\s+(?:did|tried|thought|used|got|put)\b/gi, " ");
  }
  if (id === "place" && /^(?:i|we)(?:['’]?m| am| are)?\s+(?:understand|get|got|follow|fine with|ok with|okay with)\b/i.test(sentence) && !/\b(?:until|up to|but|except|after|apart from)\b/i.test(sentence)) return "";
  return sentence;
}

/** Numbers that count tries, time or questions, not maths. */
const COUNTS = /\b(?:step|line|question|q|number|no|part|ex|exercise)\.?\s*\d+|\b\d+\s*(?:times|hours?|hrs?|minutes?|mins?|days?|videos?|ways|goes)\b/gi;

function isVague(sentence: string): boolean {
  if (/\d/.test(sentence.replace(COUNTS, ""))) return false;
  return sentence.replace(COUNTS, " ").toLowerCase().replace(/['’]/g, "").split(/[^\p{L}]+/u).filter(Boolean).every((w) => HOLLOW.has(w));
}

const UNSURE: Record<PartId, RegExp | null> = {
  place: /\bcan['’]?t tell which (?:step|line|part)\b|\bdo(?:n['’]?t| not) know (?:where|how) to (?:start|begin)\b|\bno idea where\b/i,
  attempt: /\bdo(?:n['’]?t| not) have my own idea\b/i,
  request: null,
};

export function sentences(text: string): string[] {
  // Keep decimals such as 0.75 in one piece.
  return text
    .split(/(?<=[?!])\s+|(?<=[^\d]\.)\s+|(?<=\d\.)\s+(?=[A-Za-z])|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * `ignore` holds text the app added, such as the problem itself, which often contains a question mark.
 * Only its first appearance is dropped, so a very short problem can't erase the student's own words.
 */
export function checkParts(text: string, ignore: string[] = []): PartResult[] {
  let own = text;
  for (const piece of ignore) if (piece.trim()) own = own.replace(piece.trim(), () => " \n ");
  // A step quoted by the app isn't something the student did, whatever words are in it.
  const theirs = own.replace(/(\bstep \d+ (?:already )?loses me: )“.*”/gi, "$1");
  return (Object.keys(PATTERNS) as PartId[]).map((id) => {
    const parts = sentences(id === "place" ? own : theirs);
    const matches = PATTERNS[id].flatMap((pattern) => parts.filter((s) => pattern.test(claimed(id, s))));
    const honest = (s: string) => UNSURE[id]?.test(s) ?? false;
    const clear = matches.find((s) => !honest(s) && !(id === "attempt" && isVague(s)));
    const evidence = clear ?? matches.find(honest) ?? matches[0] ?? null;
    const unsure = clear === undefined && evidence !== null && honest(evidence);
    return { id, found: evidence !== null, vague: evidence !== null && clear === undefined && !unsure, unsure, evidence };
  });
}

const ENGLISH = new Set(
  ("a about add added after again all am an and any are as ask at back be because before but by can cant come could did didnt different divide divided do does doesnt dont down each " +
    "equals for from get gets getting give go goes got had has have he help hint how i if im in into is isnt it its ive just know left less like line lost make makes maths me mean means minus more " +
    "multiplied multiply my need no not now number of off on one only or original other out over part per percent please pls plz plus price problem put question right sale same say says see she should so " +
    "some step stuck subtract take takes than that thats the their them then there they thing think thinking this thought times to took total tried try two u understand undo up use used was wasnt we what when " +
    "where which who why will with work working would wrong x y you your idk ok okay thanks thank hi hey hello find value amount equation both side sides half quarter third double answer").split(" "),
);

/** School words from other subjects. They only show that a message is in English; they don't count as an attempt. */
const SUBJECT = new Set(
  ("acceleration accelerate acid angle area array atom axis ball base bond bracket brackets cancel cancels cell charge code column constant current data decimal degrees denominator density energy equal error expand " +
    "factor factorise false force formula fraction fractions friction function gradient graph gravity height horizontal index input inside integer length light list loop loops mass mole molecule momentum negative number " +
    "numerator outside output over positive power pressure print printed prints probability program python radius range ratio reaction reaches reached root row runs shape speed square string sum temperature term " +
    "time top true underneath upward downward upwards downwards value values variable variables velocity vertical voltage volume wave weight whole width zero checked calculated first last next each every").split(" "),
);

/** True for a sentence we can't check, because most of its words aren't ones we know in English. */
function notEnglish(sentence: string): boolean {
  if (/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(sentence.replace(/[αβγδεθλμπρστφωΔΣΩ]/g, ""))) return true;
  const words = sentence.toLowerCase().replace(/['’]/g, "").split(/[^\p{L}]+/u).filter(Boolean);
  if (words.length < 4) return false;
  return words.filter((w) => ENGLISH.has(w) || HOLLOW.has(w) || SUBJECT.has(w)).length / words.length < 0.4;
}

/** We only look for English words, so anything else should get no crosses. */
export function canCheck(text: string): boolean {
  return !sentences(text).some(notEnglish);
}

/**
 * Someone who filled in a box has said something there, even if we don't recognise the words.
 * So a filled box is never reported as missing. It can still be reported as vague.
 */
export function trustBoxes(parts: PartResult[], boxes: Partial<Record<PartId, string>>): PartResult[] {
  return parts.map((p) => {
    const text = boxes[p.id]?.trim();
    return p.found || !text ? p : { ...p, found: true, vague: p.id === "attempt" && isVague(text), unsure: false, evidence: text };
  });
}

/** True when the answer appears as a number of its own, so 80 matches "$80" but not "180" or "0.80". */
export function mentionsAnswer(text: string, answer: string): boolean {
  const n = answer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\d.])${n}(?!\\d|[.,]\\d)`).test(text);
}

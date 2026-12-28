<div align="center">

<a href="https://unasked-zeta.vercel.app"><img src="docs/media/cover.jpg" width="100%" alt="Two students send the same message: i got $75, im stuck on step 2, can i get a hint. One added a quarter of the sale price back on. The other read 75% as $75."></a>

<h1>Unasked</h1>

**Same wrong answer. Same words. Different help.**<br>
Unasked helps a stuck student say what they tried, so a friend has somewhere to start.

<a href="https://unasked-zeta.vercel.app"><img src="docs/media/button-try.svg" alt="Try it live" height="44"></a>
<a href="https://youtu.be/ZNNgtlQ_6-s"><img src="docs/media/button-film.svg" alt="Watch the film" height="44"></a>
<a href="https://unasked-zeta.vercel.app/read"><img src="docs/media/button-read.svg" alt="Read the real messages" height="44"></a>
<a href="docs/JUDGES.md"><img src="docs/media/button-tour.svg" alt="Five-minute tour" height="44"></a>

[The problem](#the-problem) · [See it work](#see-it-work) · [25 people](#what-25-people-taught-us) · [What's inside](#whats-inside) · [How it works](#how-it-works) · [Limits](#what-we-havent-shown) · [For teachers](#for-teachers) · [Run it](#run-it)

| 39 of 47 | 25 | 366 | 0 |
|:---:|:---:|:---:|:---:|
| students who needed help<br>never asked a specific question<br>([UCLA, 2004](https://cresst.org/wp-content/uploads/R627.pdf)) | adults tried it<br>and changed<br>what we built | automated<br>tests | accounts,<br>installs or<br>AI calls |

</div>

## The problem

A jacket is 25% off and now costs $60. What was the original price? A friend texts you:

> i got $75. im stuck on step 2. can i get a hint?

You can't tell what to write back, because two different students could send exactly that.

| What they did | The question that helps |
|---|---|
| Added a quarter of $60 back on | "Which price was it a quarter of?" |
| Read "75% left" as $75 | "75% of what?" |

Swap those two replies and neither fits. One sentence decides which is right, and it's missing.

## See it work

**[Watch the 92-second film](https://youtu.be/ZNNgtlQ_6-s)**, or see the two main ideas here.

**Add one sentence, and you know what to ask. Swap it, and the right reply flips.** [Try it](https://unasked-zeta.vercel.app)

<a href="https://unasked-zeta.vercel.app"><img src="docs/media/swap.gif" width="100%" alt="A message gains the sentence: i added a quarter of the $60 back on. The reply 'Which price was it a quarter of?' is ticked. The sentence changes to: i thought the 75% left meant $75. Now '75% of what?' is ticked."></a>

**Don't know what you did? Say you guessed.** [Help me find it](https://unasked-zeta.vercel.app/ask) asks three small questions and never hints at the right method.

<a href="https://unasked-zeta.vercel.app/ask"><img src="docs/media/help-me-find-it.gif" width="100%" alt="Someone types: i guessed. They tap 25% and $60, then 'took 25% and added it on', then type 75. The message becomes: I took 25% of $60 and added it on. I got 75."></a>

## What 25 people taught us

On 28 December 2026, 25 adults tried the jacket problem alone. 15 got stuck. Each wrote to a friend in their own words, told us privately what they were thinking, then wrote again with Unasked.

**Not one of the 15 described what they had done with the numbers.** Not to the friend, not in private, and not with the Unasked we had then. Our best guess is that you can't write down a thought you haven't found yet. So the same day, we built **Help me find it**.

13 of the 15 would rather send the message they wrote with Unasked. That tells us what they liked, not what works better.

- **[Read what they wrote](https://unasked-zeta.vercel.app/read)** and see if you can tell what each person was thinking.
- **[See every number](https://unasked-zeta.vercel.app/about#real-attempts)**, with the limits next to it.
- **[The method and its log](study/ATTEMPT-PROTOCOL.md)** lists everything that changed or went wrong. A [copy was archived](https://web.archive.org/web/20261228075205/https://unasked-zeta.vercel.app/attempt-method.txt) before the first answers reached us.

## What's inside

| | Page | What you do there |
|---|---|---|
| 🔁 | [Swap one sentence](https://unasked-zeta.vercel.app) | Watch the picture of their thinking change, and the useful reply with it |
| ✍️ | [Write your own](https://unasked-zeta.vercel.app/ask) | Build a message about any problem, with **Help me find it** and **Show it big** |
| 👥 | [Ask both classmates](https://unasked-zeta.vercel.app/try/both) | Both say 16 and show the same working. Find the question that tells them apart |
| 🎲 | [Play in pairs](https://unasked-zeta.vercel.app/try) | Can your friend tell what you were thinking? |
| 🔎 | [Read the real messages](https://unasked-zeta.vercel.app/read) | 15 people, before and after |
| 🖨️ | [Print it](https://unasked-zeta.vercel.app/pairs) | A 15-minute paper version for a class |

<p align="center"><img src="docs/media/6-somewhere-to-start.jpg" width="49%" alt="A finished message: I took 25% of $60 and added it on. I got 75."> <img src="docs/media/7-ask-both.jpg" width="49%" alt="A 5 metre garden: 20 metres of fence, but 25 square metres of ground. Two classmates' answers split."></p>

## How it works

```mermaid
flowchart TD
  A(["“i guessed”"]) --> C["Which numbers did you use?<br/>25% and $60"]
  A --> D["What did you do with them?<br/>took 25% of $60 and added it on"]
  A --> E["What did you get?<br/>75"]
  C --> F["Your message: where you got lost, what you tried, what you want to know"]
  D --> F
  E --> F
  F --> G(["A friend with somewhere to start"])
```

Everything happens in the browser. There's no server to send your words to, and the page tells the browser to block background connections to other sites.

| File | What it does |
|---|---|
| [`src/lib/message.ts`](src/lib/message.ts) | Puts the message together from the student's own choices |
| [`src/lib/findIt.ts`](src/lib/findIt.ts) | Asks what they did without hinting at the right method |
| [`src/lib/early.ts`](src/lib/early.ts) | Keeps taps made before the page has finished loading |
| [`src/lib/parts.ts`](src/lib/parts.ts) | A simple word check. It got only 22 of 40 new messages right, so it asks about the attempt and never judges it |
| [`src/lib/study/`](src/lib/study) | The counting rules for the test with real people |

Built with Next.js, React and TypeScript.

### How it's checked

The 366 tests check, among other things, that:

- nothing we suggest for the jacket problem gives away the answer
- swapping the sentence changes nothing else in the message
- a student's own edits are never replaced unless they ask

We also check the layouts in Chromium and WebKit, from a small phone to a desktop, and scan pages for accessibility problems with axe.

## What we haven't shown

- That Unasked helps anyone learn maths, or that a friend really gives a better hint.
- That **Help me find it** works. It's new, and no one has tested it yet.
- That it helps students who stay quiet because asking feels risky.
- That it beats a plain form with three blanks. We wrote [a test for that](study/PROTOCOL.md) and haven't run it.
- How often real students say what they've tried. We counted with AI, a person checked, and [the count failed](study/REAL-OPENINGS.md).

## For teachers

The [paper version](https://unasked-zeta.vercel.app/pairs) takes 15 minutes and needs no devices. Each student gets a card saying how they went wrong and writes a message asking for a hint. They swap messages, write the first question they'd ask back, then unfold the cards and see if it fits.

We wrote the six examples for the jacket problem with help from an AI assistant, and a maths teacher checked them. No class has tried the activity yet.

## Earlier work

[Webb and others (2004)](https://cresst.org/wp-content/uploads/R627.pdf) recorded seventh-graders working in groups on percentages. [Graesser and Person (1994)](https://doi.org/10.3102/00028312031001104) looked at how rarely students ask questions in class. [HelpCoach (2026)](https://arxiv.org/abs/2609.28918) is the closest earlier work we know. It helps students ask a chatbot. We care about the person who reads the message.

## Run it

Use Node 24.15+ or Node 26 for the test suite.

```sh
npm install
npm run dev        # http://localhost:3000
npm test
npm run typecheck
npm run build
```

It needs no environment variables.

<details>
<summary>Test the study pages end to end</summary>

Install Playwright and Chromium locally, run `npm run start -- --hostname 127.0.0.1 --port 3219` after building, then `node scripts/rehearse.cjs` in another terminal. It is a developer test and saves nothing.

</details>

## Credits

- **Eedi Misconceptions Graph v1.0** by Eedi, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), from [Hugging Face](https://huggingface.co/datasets/Eedi/Eedi-Misconceptions-Graph). We quote the entries that match four of our examples.
- **Question-Anchored Tutoring Dialogues 2k** by Zent, Smith and Woodhead (2025), from [Hugging Face](https://huggingface.co/datasets/Eedi/Question-Anchored-Tutoring-Dialogues-2k), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Used for non-commercial research. This repository holds totals only and none of the messages.
- **AI assistants** helped us plan, write and test this project. The voices in our film are [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open text-to-speech model.

The code is under the [MIT licence](LICENSE). That doesn't cover the Eedi data.

# Unasked

**Stuck? Unasked asks which numbers you used, what you did with them and what you got. Then it puts that in a message, so a friend has somewhere to start.** [Try it in three minutes](https://unasked-zeta.vercel.app), or take the [five-minute tour](https://github.com/Krishiv1611/unasked/blob/main/docs/JUDGES.md). No sign-up, nothing to install, no AI running.

## Inspiration

A jacket is 25% off and now costs $60. What was the original price? The answer is $80, but a friend sends you this:

> i got $75. im stuck on step 2. can i get a hint?

What do you write back? You can’t tell, because two different students could send exactly that.

- One added a quarter of $60 back on. They need to hear **“which price was it a quarter of?”**
- The other read “75% left” as $75. They need to hear **“75% of what?”**

Same words, different help. A wrong answer doesn’t show where someone got lost. So the friend guesses, or just sends the answer, and the misunderstanding is still there.

**Why it matters**

- **Stuck students rarely say where.** UCLA researchers recorded seventh-graders working in groups on percentages. **Of the 47 who needed help, 39 never asked a specific question.** When that happened, the authors write, “groups had difficulty determining students’ areas of uncertainty” ([Webb and others, 2004](https://cresst.org/wp-content/uploads/R627.pdf)).
- **It goes with learning.** In that same unit, students who asked more specific questions scored higher on the test afterwards. That doesn’t prove one caused the other, and a specific question isn’t quite the same as saying what you tried.
- **It’s bigger than one school.** Across classroom studies in several countries, a whole class asked about three questions an hour. One reason the authors give is that students struggle to spot what they don’t know ([Graesser and Person, 1994](https://doi.org/10.3102/00028312031001104)).

Most of the tools we looked at use software to work out the student’s mistake. We wondered what would happen if the student could say it themselves. Then help could come from anyone: a friend, a parent, a teacher with 30 seconds.

The closest earlier work we know, [HelpCoach](https://arxiv.org/abs/2609.28918), helped college students ask a chatbot clearer questions. **We help a student explain their thinking to a person.**

## What it does

**[Help me find it](https://unasked-zeta.vercel.app/ask)** is the heart of it. Type “i guessed” and it doesn’t argue. It asks:

- Which numbers did you use? *25% and $60*
- What did you do with them? *took 25% of $60 and added it on*
- What did you get? *75*

Your message now says **“I took 25% of $60 and added it on. I got 75.”** You can change every word. It works on your own problems too, and it never hints at the right method. It’s new, and no one has tested it yet.

Around it:

- **[Swap one sentence](https://unasked-zeta.vercel.app).** Change what the student says they tried, and watch the useful reply change with it.
- **[Ask both classmates](https://unasked-zeta.vercel.app/try/both).** How much fence does a 4 m square garden need? Two classmates both say 16, for different reasons. Find the question that tells them apart.
- **[Play it with a friend](https://unasked-zeta.vercel.app/try).** Can they tell what you were thinking?
- **Show it big** turns your phone into a sign, for when saying it out loud is the hard part.
- **[A 15-minute paper version](https://unasked-zeta.vercel.app/pairs)** for classes with no devices.

## How we built it

Unasked is a Next.js, React and TypeScript site. Your browser puts the message together from your own choices, with no account. What you type stays there until you send it, and the site is free to run. More than 300 automated tests run on the code, and some of them check that nothing we suggest for the jacket gives away the answer.

We wrote the six examples for the jacket with help from an AI assistant, and a maths teacher checked them. Four match [Eedi’s published list of misconceptions](https://huggingface.co/datasets/Eedi/Eedi-Misconceptions-Graph) (CC BY 4.0). We also used AI assistants to help plan, code, test and write, and the voices in our video are computer-made (Kokoro).

## Challenges we ran into

- **Our word check failed, so we took its job away.** It ticked a box when it thought you’d said what you tried. On 40 new messages it got 22 right. Now it asks you instead of judging you.
- **Taps disappeared.** When someone came back to the game in the browser engine iPhones use, 15 of our 36 fast test taps were lost. We changed how the page starts, and now none are.
- **We threw out our best number.** Two AI models counted how often real students tell a tutor what they tried. A person checked 40 of the chats and agreed on 26. We’d decided beforehand that we needed 34, so we don’t use it.

## Accomplishments that we’re proud of

- **We tried it with 25 real people, and let them change it.** They showed us what was missing, and we built it the same day.
- **We show the results that don’t flatter us.** The [rules were archived](https://web.archive.org/web/20261228075205/https://unasked-zeta.vercel.app/attempt-method.txt) before the first answers reached us, and [our log](https://unasked-zeta.vercel.app/attempt-method.txt) lists what went wrong.
- **You can check for yourself.** [Read what people really wrote](https://unasked-zeta.vercel.app/read), without names, and see if you can tell what each person was thinking.
- **Anyone can use it.** It needs no account, and there’s a version that needs only paper.

## What we learned

On 28 December, 25 adults tried the jacket problem alone. **15 got stuck,** and three of them gave the same $75 as our example. Each of the 15 wrote to a friend in their own words, told us privately what they were thinking, then wrote again with Unasked.

**Not one of the 15 described what they had done with the numbers.** Not to the friend, not in private, and not with the Unasked we had then. They said they had guessed, or forgotten, or didn’t know. Our best guess is that **you can’t write down a thought you haven’t found yet.** That’s why we added the three smaller questions in **Help me find it**.

Also, 13 of the 15 would rather send the message they wrote with Unasked. That tells us what they liked, not what works better.

**The limits.** These were adults we know, on one problem. We only noticed the main finding afterwards, so it’s an observation and not a test. Our own page also said “I guessed” was a fine answer, and three people wrote exactly that. Two people also judged which messages were clearer. They agreed on only 19 of 30, and there were other problems, so we don’t count it.

**What we still don’t know** is whether a friend really gives a better hint, whether anyone learns more maths, and whether it helps students who stay quiet because asking feels risky.

## What’s next for Unasked

- **January: can people find their thinking?** We’ll try Help me find it with 15 to 25 new stuck people, and have the people judging their messages practise first. Our starting point is 0 of 15. *If fewer than half can say what they did,* we’ll try drawing it instead.
- **February: does it work in a classroom?** Two teachers run the 15-minute paper activity. We’ll look for them in January. *If fewer than half the pairs finish,* we’ll cut it down.
- **March: does the habit last?** One class uses Unasked for a week and another doesn’t, decided by a coin. A week later, with it switched off, can a tutor who doesn’t know them tell what each student tried? *If the tutor doesn’t get more right for the class that used it,* we haven’t taught the skill, and we’ll say so.

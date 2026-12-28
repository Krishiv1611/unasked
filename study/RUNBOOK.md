# Running it: 28 December 2026 (India time)

Use the main production address, not a preview link. Below, `SITE` means that address.

## Two tests, in this order of importance
1. **The Real Attempt Test** ([method](ATTEMPT-PROTOCOL.md)). One link, about five minutes, any number of adults, any time until 5 pm. **Do this one whatever happens.**
2. **The Stranger Test** ([method](PROTOCOL.md)). Eleven people in a fixed order. Run it only if all eleven are booked by 10:30 am. Otherwise leave it, and the site goes on saying it hasn't been run.

Nobody can be in both. Everyone must be 18 or older and new to Unasked.

| Job | People |
|---|---|
| Real Attempt Test | As many as you can. Twenty or more is a good target. At least five have to get it wrong before anything is compared |
| Coders for it | 2, free from 5 pm, who haven't done the test |
| Stranger Test, if it runs | 6 writers, 3 readers, 2 scorers, and spares |
| Maths reviewer | 1 |
| Phone testers | 2 |

**One teammate, 20 minutes, tonight or before 9 am:** open `research/qatd/check-40.html` on the laptop and sort 40 real chats by the [rules](REAL-OPENINGS.md), without looking at the AI's answers. The count of real requests can't go on the front page or in the film until this is done.

## Before 10:55 am
- Open `SITE`, `SITE/try`, `SITE/about` and `SITE/method.txt` signed out. No login should appear.
- Give the [maths review sheet](MATHS-REVIEW.md) to the reviewer. Make any corrections now.
- Open `SITE/study/desk` on one laptop and use that same browser all day.
- Open one writer link, one reader link and one scorer link yourself to see that they load. Clear the desk afterwards.

## 10 am: the phone test (2 people)
Send `SITE`. Say only: "Try this for two minutes." Then ask: "In one sentence, what is this for?"

**Keep the opening** unless both take it for a maths quiz. If they do, make `/ask` the first page. Fix anything that stopped them.

## 10:55 am: freeze
Write down the commit and deployment you are using. From here until the last scorer finishes, push nothing to any branch and redeploy nothing. Keep volunteers away from the public pages: they open only their own link.

## 11 am to 5 pm: the Real Attempt Test
Keep `SITE/study/attempts` open on the same laptop all day. It walks you through five steps.
1. Send `SITE/study/solve` to everyone. Suggested message: "Can you spare five minutes for a short maths problem and a message? You must be 18 or older. Please don't look it up. At the end, copy the code and send it back to me."
2. Paste every code in as it arrives. **Chase people who don't send a code:** their answers exist only on their phone.
3. At 5 pm, close collection. Send each coder their link.
4. Paste the coders' codes in. Settle differences by reading out the message only.
5. After 7 pm, save **Copy the results file** as `src/data/attempts.json`. Read every message, take out any personal detail, then save **Copy the messages for the site** as `src/data/attempt-messages.json`. That opens `/read`. Keep the full record private.

One phone can be used by one person only.

## 11 am to 6 pm: the Stranger Test
The desk page walks through all seven steps. In short:
1. Draw the order. Give the writer links out in that order.
2. Paste the writers' codes in. Wait for all six.
3. Send the three reader links. Paste their codes in.
4. Send the two scorer links. Paste their codes in. Settle disagreements by reading out the reply only.
5. Keep the full record private. Allow withdrawals until 7 pm IST. If anyone withdraws, exclude their data and any dependent responses, record the departure and mark the pilot incomplete. Respect the deadline even if a comparison becomes impossible.
6. If the pilot is complete, read all 12 messages, remove any personal detail, and save **Copy the messages for the site** as `src/data/messages.json`. That opens `/read`, where visitors try to work out each real message.
7. After the withdrawal window, save only **Copy the results file** as `src/data/results.json`. This puts real counts under `pilot`. Check that no free text or participant codes are in the file. Leave `pilot` null if no one took part. Rebuild and redeploy when ready.

Suggested invite: "Could you help with a short maths message test? It takes 6 minutes (readers and scorers: 12). You don't need to be good at maths. Please don't look anything up." Don't mention Unasked or what we hope to find.

If someone drops out, get a new person to use the same link on a new device. If you're short at 6 pm, stop. The page will say the pilot is incomplete.

## If someone is really stuck (up to 3 people)
Ask first: "What would you send a friend right now?" Then let them use `SITE/ask`. Then ask: "Would you send this one? What did it get wrong?" Quote them only with permission.

## Submit early
**Version 1 at 6 pm IST** is a safety net: the live site, the film and the write-up as true at that moment. **Version 2 after 7 pm**, once withdrawals close, adds the real results. Search the write-up for `YOUR-SITE` before each one. There should be none left.

Aim for 6 pm IST on 28 December. Submit even if results aren't in. Update the status in the [write-up](../docs/DEVPOST.md) if collection has begun. If results arrive, use the exact verdict from About and include limitations, first round and any departures. Update any obsolete captions. [Edit the hackathon submission](https://help.devpost.com/article/123-how-to-edit-a-submission) and confirm its preview before 11:15 am IST on 29 December.

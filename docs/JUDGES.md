# Unasked in five minutes

Open **https://unasked-zeta.vercel.app**. No sign-up. Prefer to watch? [The film](https://youtu.be/ZNNgtlQ_6-s) is 92 seconds.

1. **[The first screen](https://unasked-zeta.vercel.app).** Pick a reply, or say you can't tell. Add the missing sentence, choose a reply, then swap that one sentence. The picture changes, and so does the reply that helps.
2. **[Ask both classmates](https://unasked-zeta.vercel.app/try/both).** Both say 16. Ask for their working: it's the same. Ask what they counted, then change the garden to 5 m.
3. **[Write your own](https://unasked-zeta.vercel.app/ask).** Pick a step, type "i guessed" and press **Help me find it**. Then press **Show it big**. **My own problem** takes anything you've been stuck on.
4. **[About](https://unasked-zeta.vercel.app/about).** What 25 people taught us, and a word check you can try to fool.
5. **[Read the real messages](https://unasked-zeta.vercel.app/read).** Can you tell what each person was thinking?

## Questions you may have

- **Isn't this just a template?** The three boxes are close to one. What's different is that you find out whether another person understood you. A template can't tell you that.
- **Does it work?** We don't know yet if it makes messages clearer. We do know what 25 adults wrote when they tried it, and that it changed what we built. The [method](https://unasked-zeta.vercel.app/attempt-method.txt) and its pass mark were published before anyone took part. The Internet Archive [saved a copy](https://web.archive.org/web/20261228075205/https://unasked-zeta.vercel.app/attempt-method.txt) at 1:22 pm India time on 28 December. What we found is on [About](https://unasked-zeta.vercel.app/about#real-attempts). We haven't tested whether it helps anyone learn maths.
- **Why not have an AI ask the questions?** Some tools do. We care about the message one person sends another, so nothing here needs an AI to run.
- **What happens to what I type?** It stays in your browser unless you copy or share it.

## Where things are

| File | What it does |
|---|---|
| `src/lib/message.ts` | Puts the message together |
| `src/lib/findIt.ts` | Helps someone say what they did |
| `src/lib/parts.ts` | The word check, and its limits |
| `src/components/Opening.tsx`, `AskBoth.tsx`, `PairGame.tsx` | The three scenes |
| `src/lib/study/attempt.ts` | The counting rules and the pass mark |
| `study/ATTEMPT-PROTOCOL.md` | The method, with a log of changes |
| `tests/` | The automated tests |

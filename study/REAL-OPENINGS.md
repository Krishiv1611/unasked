# How do stuck students ask? Counting real openings

Rules written on 27 December 2026 after reading 16 chats from the training part. The test part had not been read.

**Question.** When a student asks a tutor for maths help, does their request say what they tried or thought?

**Data.** [Question-Anchored Tutoring Dialogues 2k](https://huggingface.co/datasets/Eedi/Question-Anchored-Tutoring-Dialogues-2k) by Zent, Smith and Woodhead at Eedi ([paper](https://arxiv.org/abs/2505.16931)), CC BY-NC-SA 4.0. Real chats between students on a UK maths platform and human tutors. Used here for non-commercial research. We publish totals only, no messages, and make no attempt to identify anyone.

**Sample.** 150 chats drawn at random from the test part (seed 20261227). Coders see the first 12 messages.

**What is coded.** The student's request: everything they write before the tutor's first maths question or explanation. Greetings don't count. If they write nothing but a greeting before then, code what they wrote as general.

| Code | Meaning | Made-up example |
|---|---|---|
| T | Says something they tried, worked out or believe about the maths, or how they got an answer | "i added them and got 12 but its wrong" |
| A | Offers an answer to check, without saying how | "is it b?" |
| S | No attempt, but names the particular word, step or part they don't understand | "what does factorise mean" |
| V | General: needs help, is stuck, doesn't get the question | "im stuck on this" |
| X | Can't be coded: not a request for maths help, or the tutor starts the maths before the student writes anything | |

If two fit, use the first in the order T, A, S, V.

**Coders.** Two AI models code all 150 separately, without seeing each other's codes. Where they differ, a third pass decides from the rules. We report how often the two agreed. **A person should then check at least 40**, and we say whether that has happened.

**What we report.** The count of each code out of the chats that could be coded. Main number: how many requests were T.

**Limits, always printed with the number**
- Eedi kept only chats with at least 20 messages, so quick fixes are missing.
- They kept only chats that began before the student chose an answer, so some students may not have tried anything yet.
- Each chat was tied to a question, so the tutor may have seen it, and students may have thought that was enough. (Corrected on 28 December. We first wrote that the tutor could see it, but the source doesn't say so.)
- One platform, mostly younger students. It isn't every student, and it isn't texting a friend.

---

# Results

Added after counting. The rules above were not changed.

| Code | Chats |
|---|---|
| T, says what they tried or thought | 6 |
| A, an answer without how | 8 |
| S, names the part they don't get | 19 |
| V, general | 106 |
| X, can't be coded | 11 |

- **6 of 139** codable requests were T, about 4%. The 95% interval is roughly 2% to 9% for the test part these came from.
- The two AI coders gave the same code to all 150 chats, so no third pass was needed. We checked their logs: neither opened the other's file. They are related models and may share the same blind spots, so this is weaker evidence than two people agreeing.
- They marked these as close calls: 14, 26, 35, 41, 107, 114, 130. Taking every one of them the other way moves T to between 2 and 9.
- **Checked by a person: yes, and it failed.** On 28 December 2026 a person sorted 40 of the chats, picked at random, without seeing the AI's answers. They gave the same code to 26 of 40 (kappa 0.42). We had set the bar at 34 beforehand.
- In those 40 the person's codes were T 10, A 2, S 7, V 19 and X 2. The AI's were T 2, A 2, S 5, V 30 and X 1. The person found more students who said what they had tried.
- **So we don't use 6 of 139 as a finding.** Nothing was recoded afterwards.

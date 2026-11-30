# Spec: AI licence usage and savings

> **TL;DR**
> One screen for Maya. It shows what the company spends on three AI tools, how many seats are really adopted, and how much could be saved yearly at renewal. She flags seats to reduce and watches the saving add up. Exec and senior seats always need a check first. Usage means real workflows, never logins.

---

## 01 / Job to be done

When renewals are coming, Maya wants to see who really uses each AI tool, so the board can decide whether to cut seats, push adoption, or both.

## 02 / Objective and success metric

- **Objective:** give the board the numbers to decide: save money, grow adoption, or both.
- **Success:** under 10% of flagged seats are reinstated or questioned within 90 days of removal.
- **Hypothesis to test, not a target:** about a third of seats are saveable.

## 03 / What "used" means

Each tool has 4 workflows. Usage is judged per person, per tool, over the last 30 days. Logins and sessions never count.

| Tool | Monthly price per seat | Workflows |
| --- | --- | --- |
| Microsoft 365 Copilot | $30 | Copilot Chat, Word drafting, Outlook summaries, Teams recaps |
| GitHub Copilot | $19 | Completions accepted, Copilot Chat, PR summaries, code review |
| Meeting summariser | $20 | Meetings recorded, summaries shared, action items created, ask across meetings |

## 04 / The core rule

A function `classifySeat(person, tool, usage)` returns one bucket and a plain reason:

1. **Left:** the person has left, per the HR list. Saveable.
2. **No data:** the tool reported nothing for this person. Not saveable.
3. **Adopted:** used 3 or 4 workflows in the last 30 days.
4. **Minimal:** used 1 or 2 workflows in the last 30 days.
5. **Unused:** used 0 workflows in the last 30 days. Saveable.

If the person is senior or exec, any saveable seat is marked **Check first**. The reason always names the workflows used, and says when it rests on a single signal.

## 05 / What the user sees first

- Headline: yearly spend across all tools, and the yearly amount saveable now.
- Per tool: seats, yearly spend, and a count of seats plus yearly cost in each bucket (adopted, minimal, unused, left, no data).
- Adoption rate per tool: adopted seats divided by seats with data.
- Below: a list of saveable seats, worst first, with name, team, tool, bucket and reason.

## 06 / The one main action

Flag a seat for reduction. The flagged saving (yearly) updates at once, is saved to the database and survives a refresh. Undo is allowed. Flagging records intent only. Nothing is removed or sent.

## 07 / Rules from discovery

- Never count logins as use.
- Seats are cut only at renewal, so savings are shown as yearly. Seats can be reassigned at any time.
- Exec and senior seats are flagged for a check, never cut straight away.
- The screen serves both decisions. It doesn't recommend one.

## 08 / Edge cases (one named seed row each)

- A leaver who still holds all three licences.
- An exec with zero workflows: saveable, but marked Check first.
- A person with heavy logins but zero workflows: Unused.
- A person on exactly 3 workflows: Adopted. A person on exactly 2: Minimal.
- A person whose only signal is one workflow used once: Minimal, reason says single signal.
- A person with no data from the meeting summariser: No data, not saveable.

## 09 / In scope

Seed script for 400 staff (realistic and messy), the classify rule with unit tests, one screen, flag and unflag with a running yearly saving, 375px layout.

## 10 / Out of scope

Real vendor or HR integrations, actually removing seats, emailing anyone, sign-in, reassigning seats, charts, adding new tools through the UI.

## 11 / Open questions

- Are the 4 workflows per tool right? These are assumed until checked against real admin exports.
- Contract prices, which will replace list prices.
- Is 90 days after removal the right window for measuring friction?

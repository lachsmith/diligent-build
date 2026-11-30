# Discovery notes

> **TL;DR**
> Maya pulls AI tool usage from three vendor reports and still can't tell whether the company is getting value from its licences. Renewals are coming and the board has to decide between cutting seats and pushing adoption. We'll build one screen that shows spend per tool, splits licences into adopted, minimal and unused by real use (not logins), and lets her flag seats to reduce with a running yearly saving. Senior and exec seats are flagged for a check before any removal.

---

## 01 / Discovery

**1. What does "used" mean to you? A login isn't really use.**
*Default if no answer:* real use per tool (prompts sent, suggestions accepted, meetings summarised), not logins.

Answer: not answered, so we use the default. Definitely not logins.

**2. What decision are you making, and by when? Does the CFO want a saving, or proof the tools are worth it?**
*Default if no answer:* a confident list of seats to cut before renewal, shown as the yearly saving.

Answer: could be either: a saving, or proof of adoption and value. We need to find out. The screen should let people answer it and make the call.

**3. Who is it costly to get wrong?**
*Default if no answer:* execs and rare-but-critical users, so check first and keep undo.

Answer: senior and exec seats are flagged for a check before removal.

**4. Can you cut seats, or only reassign them? Is anyone waiting for one?**
*Default if no answer:* cut only at renewal, reassign any time.

Answer: use the default.

**5. What data can you get?**
*Default if no answer:* vendor admin exports and an HR staff list, seeded for now.

Answer: use the default.

**Other notes**

- Today Maya opens three platforms' reports in tabs or exports. Some tools don't provide usage data at all, and most give limited data.
- The list of tools and vendors may grow.
- The company wants to know whether it is AI-led or not.
- They want usage beyond logins so they can see what is actually happening across the organisation.

---

## 02 / What we'd build first

**Problem:** the business doesn't know what it could save on AI licences, whether it should, how people are adopting the tools, or how it is tracking as an AI-first company. With renewals coming, it is deciding blind, whether that decision is to save money, improve efficiency or drive adoption.

**Objective:** give Maya the numbers and the means to help the board decide: save money, grow adoption, or both, so the business can become AI-led.

**Success as a number:** under 10% of licence removals cause friction, and roughly a third of licences are saveable, if Maya's hypothesis holds.

**What "used" means:** real adoption of a workflow in each vendor's tool, not a login or a session.

**First screen:** headline figures for spend per tool and the saveable amount per usage bucket (adopted, minimal, unused and removable), plus answers to the discovery questions above.

**One action:** flag a person's licence for reduction, with a running total of the saving across all flagged licences.

**Edge cases to seed:**

- People who have left the company but still hold licences.
- Senior or exec staff who must be checked with before removal.

---

## 03 / Assumptions we're building on

| Assumption | Why it's reasonable | How we'd check |
| --- | --- | --- |
| "Used" means real use per tool (prompts sent, suggestions accepted, meetings summarised), not logins. | Discovery default; Maya confirmed logins aren't use. | Review per-tool signals with Maya. |
| Seats are cut only at renewal and can be reassigned any time. | Discovery default, accepted. | Check vendor contract terms. |
| Data comes from vendor admin exports and an HR staff list, seeded for now. | Discovery default, accepted. | Get a real export from each vendor. |
| Usage is judged over the last 90 days. | No window was given, so we use the default. | Ask Maya if renewal timing suggests another window. |
| Minimal means 1 or 2 of a tool's 4 workflows; unused means none, or the person has left. | Follows from adopted being 3 of 4. | Confirm with Maya. |
| The 4 workflows per tool are: M365 Copilot (Copilot Chat, Word drafting, Outlook summaries, Teams recaps); GitHub Copilot (completions accepted, Copilot Chat, PR summaries, code review); meeting summariser (meetings recorded, summaries shared, action items created, ask across meetings). | Common features in each tool's admin reports. Not confirmed. | Check against each vendor's admin export. |
| Seat prices are list prices per month: M365 Copilot $30, GitHub Copilot Business $19, meeting summariser $20. | Typical public pricing. | Replace with contract prices. |
| A tool or person with no usage data shows as "No data" and is never counted as saveable. | Some tools don't report usage; a gap in data is not proof of non-use. | Confirm with Maya. |
| Friction is measured as the share of flagged seats reinstated or questioned within 90 days of removal. | Maya confirmed the reinstatement measure; 90 days matches the usage window. | Track reinstatements after renewal. |

---

## 04 / Decisions and what we're leaving out

- Senior and exec seats are flagged for a check, never removed straight away.
- The main action flags licences for reduction. It does not remove them.
- The screen serves both decisions (save or drive adoption). We don't pick one for the board.
- Adopted means a person uses at least 3 of a tool's 4 workflows. This is judged per tool.
- Success: under 10% of flagged seats are reinstated or questioned. The "about a third saveable" figure is Maya's hypothesis, which the screen tests, not a target.
- Scale: 400 staff across three tools: Microsoft 365 Copilot, GitHub Copilot and a meeting summariser. Seed data should be realistic and messy.

---

## 05 / Product note

*Written at wrap-up.*

# AI seats before renewal

> **TL;DR**
> One screen that shows what a 400-person company spends on three AI tools, which seats are really used, and how much could be saved at renewal. You can flag seats to reduce and see the yearly saving add up. Live at https://diligent-build.fly.dev. The data is seeded, not real.

---

## 01 / What it is

A decision tool for an ops lead preparing an AI licence renewal for the board. It covers Microsoft 365 Copilot, GitHub Copilot and a meeting summariser.

Each seat is put in one group by a single rule, judged over the last 30 days:

- **Adopted:** the person used 3 or 4 of the tool's 4 workflows.
- **Minimal:** they used 1 or 2.
- **Unused:** they used none. Logins don't count as use.
- **Left:** the person has left the company.
- **No data:** the tool sent nothing, so we can't tell. Never counted as saveable.

Unused and Left seats are saveable. Saveable seats held by senior or exec staff are marked Check first. Every seat shows its reason in plain English.

The screen opens with four figures: yearly spend, the yearly saveable amount (with the Check first share split out), the adoption rate and the yearly amount flagged so far. Below is a table comparing the tools across every group, then the saveable seats grouped by reason: left the company, unused with no logins, unused but logging in, and Check first. Flagging a seat records the decision in the database, with undo. Nothing is removed and no one is contacted.

Background and decisions are in `NOTES.md`. The signed-off spec is `SPEC.md`. Every prompt used to build it, with Claude's replies, is in [`prompts.md`](prompts.md).

## 02 / Live URL

https://diligent-build.fly.dev

## 03 / How to run it

You need Node 22.13 or later.

```bash
npm install
npm start
```

Then open http://localhost:8080. On first start the app creates `./data/app.db` and seeds 400 staff.

- `SEED_COUNT` sets how many staff to seed (default 400).
- `DB_PATH` sets the database file (default `./data/app.db`, on Fly `/data/app.db`).
- `npm run seed -- --reset` deletes the local database and seeds it again.

The app stores a schema version. If the code's version differs, it drops all tables and seeds again on start. Deploy with `~/.fly/bin/flyctl deploy`.

## 04 / How to test it

```bash
npm test
```

The tests cover every edge case in SPEC.md 08 (the rule is in `lib/rule.js`), that seeding is repeatable and only happens on an empty database, that totals add up, and that a flag survives a restart and can be undone.

To check by hand: flag a seat, refresh, and see that it stays flagged and the total at the bottom is unchanged. Tap it again to undo.

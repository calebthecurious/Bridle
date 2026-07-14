# Bridle

Racing analysis and bet discipline: ingest form and market data, score runners, and enforce a
staking gate that a human cannot talk their way around in the moment.

## Source of truth

`docs/claude-code-brief-punter-v3.md` and `docs/addendum-a-framework-rules.md` win **all** disputes —
over this file, over code comments, over anything an agent (or a human) infers from the codebase. If
this file and the docs disagree, the docs are right and this file is a bug. Fix this file.

> **Status: both docs are currently missing from `docs/`.** Everything below is a faithful summary of
> instructions given in-session, recorded so the shape isn't lost — but it is second-hand. Until the
> real docs land, treat this file as provisional and do not resolve a design question from it alone.
> Ask.

## Module map

The pipeline runs one way. Data moves left to right and never doubles back:

```
ingest  ->  analyse (morning)  ->  market (T2 re-score)  ->  discipline gate
```

- **ingest** — pull raw form and race data. No opinions, no scoring.
- **analyse (morning)** — the morning pass. Produces the day's assessment before the market speaks.
- **market (T2 re-score)** — the second pass, re-scoring in light of the market.
- **discipline gate** — the staking decision. Every bet passes through here.

Two properties hold, and they are not negotiable:

1. **One-way.** No stage reads back into an earlier one. `market` does not rewrite `analyse`'s morning
   output; it produces its own. The morning view stays on the record, so it can be graded later against
   what actually happened.
2. **The gate is unbypassable.** There is no path to a staked bet that routes around the discipline
   gate — no override flag, no "just this once" argument, no admin escape hatch. If a proposed change
   would let a bet reach the outside world without clearing the gate, that change is wrong regardless
   of how reasonable it sounds.

## Architecture amendments (Addendum A)

Three rules that override the naive reading of the pipeline.

### 1. Two-pass scoring

Scoring happens twice — once in the morning, once at T2 against the market — and the two passes are
kept as **distinct records**, not one mutated score. The morning number is not overwritten by the T2
number. Both persist.

### 2. Bounded promotion to morning top 4

Promotion into the morning top 4 is **bounded**. The set has a hard ceiling; a runner entering it is a
scarce event, not a side effect of a score crossing a threshold. The bound exists to stop the field
quietly widening into "everything looks decent."

### 3. Confidence is not probability

A confidence value is **not** a win probability and must never be used as one. Do not feed confidence
into staking maths that expects a probability, do not present it to the user as a chance of winning,
and do not let the two share a code path or a column name. They are different quantities that happen
to both be numbers between 0 and 1.

## House rules

**Proof before claims.** Never report a step as done without pasted output from the command that proves
it. A test suite that was not run is not passing. If something failed, show the failure — do not
summarise it away.

**Destructive ops need a human trigger.** Resets beyond ordinary local dev, force-pushes, and anything
touching prod happen only on the user's explicit instruction. Not when it seems obviously fine, and
not because it would unblock the current step.

**Timezone is Australia/Melbourne.** All "day" logic — race day, morning pass, cutoffs, daily limits —
is anchored to `Australia/Melbourne`. Never server-local, never UTC. See `src/lib/app.ts`
(`APP_TIMEZONE`).

**Vision odds need user confirmation.** Odds read from an image are never trusted straight into the
pipeline. The user confirms them first.

**Migrations only.** Schema changes go through Supabase migration files. Never hand-edit the local
database, never click a change into Studio. RLS on every table.

**Regenerate types after every migration.** Run `npm run db:types` (writes `src/types/database.ts`) as
part of the same change that adds the migration. A migration whose types were not regenerated is not
finished.

## Working agreement

Small steps: one instruction at a time, do only that step, prove it, commit. Never build ahead of the
current instruction.

## Commands

| Command             | Purpose                              |
| ------------------- | ------------------------------------ |
| `npm run dev`       | Next.js dev server                   |
| `npm run typecheck` | `tsc --noEmit`                       |
| `npm run lint`      | ESLint                               |
| `npm test`          | Vitest                               |
| `npm run db:start`  | Start local Supabase (needs Docker)  |
| `npm run db:reset`  | Reset local DB, replaying migrations |
| `npm run db:types`  | Regenerate `src/types/database.ts`   |
| `npm run db:diff`   | Diff local schema into a migration   |
| `npm run db:push`   | Push migrations                      |

## Stack

Next.js 15 (App Router) · TypeScript strict · Tailwind v4 + shadcn/ui (dark) · Supabase (local via CLI,
RLS everywhere) · Vitest · Anthropic SDK (later).

**Node >= 22 required** — `supabase-js` needs a native `WebSocket`, and constructing any Supabase client
on Node 20 throws. See `.nvmrc`.

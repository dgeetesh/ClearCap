# ClearCap

Borrowing power calculator for the Full-Stack AI Engineer take-home. A broker enters one client scenario and compares how much Lender A, Lender B, and Lender C will lend. Scenarios can be saved and reopened. An assistant answers questions about the current result by calling the same NestJS calculator.

## Live app

- Front end: https://clear-cap.vercel.app
- API: https://clearcap-0vt5.onrender.com
- Health check: https://clearcap-0vt5.onrender.com/health

The Render free instance can take up to a minute to wake on the first request.

Reviewers can verify the brief on the live site:

1. Click **Case 1**. Expect Lender A `$579,000` / `$3,504.97`, Lender B `$554,000` / `$3,282.43`, Lender C `$607,000` / `$3,753.21`. Lender C is highlighted.
2. Click **Case 2**. Expect Lender A `$935,000` (DTI), Lender B `$926,000` (Servicing), Lender C `$935,000` (DTI). Lender A and Lender C are both highlighted.
3. Click **Case 3**. Expect Lender A `$0`, Lender B `$0`, Lender C `$6,000` / `$37.10`. Case 3 labels A and B as servicing with negative surplus.
4. Enter `-100` as net monthly income and calculate. Expect `Net monthly income cannot be negative.`
5. Save a named scenario, reopen it, change a field, and update it.
6. Ask `Why can this client borrow more from Lender C?`. The answer should show the calculator amounts, for example `Lender C: $607,000`.

## Run locally

Requirements: Node.js 20+, pnpm, and Docker.

```bash
docker compose up -d db
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm --filter api exec prisma migrate deploy
pnpm --filter api exec prisma db seed
pnpm dev
```

- Front end: http://localhost:3000
- API: http://localhost:3001
- Health check: http://localhost:3001/health

The API reads `DATABASE_URL` from `apps/api/.env`. The default local value points at the Docker Postgres container:

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/clearcap
```

The calculator works without an AI key. Chat needs one provider key in `apps/api/.env`:

```bash
AI_PROVIDER=gemini
GEMINI_API_KEY=...
# or
AI_PROVIDER=openai
OPENAI_API_KEY=...
# or
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
```

Keep those keys on the server. Do not put them in the Next.js app.

To run the API in Docker as well:

```bash
docker compose up --build
```

## Tests

```bash
pnpm test
```

This runs:

- unit tests for all 9 official reference rows in the assignment table
- extra calculator edge cases: declared expenses above the lender minimum, zero surplus, DTI caps, negative DTI, shorter terms, rental shading, large card limits, no income, and rounding
- API checks that `/calculations` returns the same 9 reference rows
- API checks for invalid input: negative income, negative card limits, fractional dependants, unknown applicant type, missing income, loan term `0`, and loan term `41`
- scenario save, list, reopen, edit, and a missing scenario name
- chat failure when the AI key is missing, while `/calculations` still works

The assignment reference results are:

| Case | Lender | Maximum borrowing | Limit applied | Monthly repayment |
|---|---|---|---|---|
| 1 | A | `$579,000` | Servicing | `$3,504.97` |
| 1 | B | `$554,000` | Servicing | `$3,282.43` |
| 1 | C | `$607,000` | Servicing | `$3,753.21` |
| 2 | A | `$935,000` | DTI | `$5,660.01` |
| 2 | B | `$926,000` | Servicing | `$5,486.52` |
| 2 | C | `$935,000` | DTI | `$5,781.30` |
| 3 | A | `$0` | Servicing (negative surplus) | `$0.00` |
| 3 | B | `$0` | Servicing (negative surplus) | `$0.00` |
| 3 | C | `$6,000` | Servicing | `$37.10` |

## Design decisions and trade-offs

- All borrowing-power maths lives in NestJS. The Next.js app only collects inputs and displays API results. The AI tool calls that same calculator, so there is one source of truth.
- Lender rules are stored in PostgreSQL and seeded from `apps/api/prisma/seed.mjs`. Runtime calculations read the database through `LendersService`. Adding a lender is an insert, not a code change.
- Saved scenarios store the original inputs and the last calculated results. Reopening a scenario recalculates from the stored inputs so the numbers stay current if lender rules change.
- Validation happens twice: in the form for immediate feedback, and again in the API so bad requests cannot skip the UI. Messages name the field and the rule, for example `Number of dependants must be a whole number.`
- The AI assistant is provider-agnostic. Set `AI_PROVIDER=gemini`, `AI_PROVIDER=openai`, or `AI_PROVIDER=anthropic`. Optional model overrides are `GEMINI_MODEL`, `OPENAI_MODEL`, and `ANTHROPIC_MODEL`. If the key is missing, or the model times out, chat returns a clear error and the calculator keeps working.
- The UI follows a broker workspace pattern: one client form, then a side-by-side lender comparison, saved scenarios, and a scenario chat. It is original branding, inspired by Quickli's one-input, many-lenders layout.
- Vitest is used because the NestJS app is ESM. The brief allows Jest or Vitest.
- GitHub Actions installs, migrates, seeds, tests, builds, and builds the API Docker image. On `main`, it can trigger Render and Vercel deploy hooks when those repository secrets exist.

## How AI tools were used

Cursor was used to scaffold the monorepo, draft the calculator, write tests, build the UI, and add Prisma, scenarios, Docker, GitHub Actions, and the chat tool loop.

What was kept: the NestJS module split, the Prisma schema, the tool-calling chat loop, and the comparison UI.

What was changed: calculator formulas and rounding were rewritten until all 9 reference rows matched the brief. Runtime lender constants were removed from application code so calculations read PostgreSQL. Chat was kept behind a provider factory so Gemini, OpenAI, or Claude can be selected with env vars.

What was thrown away: hard-coded runtime lender rules, a Gemini-only design, and any generated code that put calculation logic in the front end.

You should still be able to explain every line in the interview. If a section is unclear, rewrite it in your own words before submitting.

## Assumptions

- Loan term defaults to 30 years and must be a whole number from 1 to 40. The brief does not give a maximum term.
- If servicing and DTI limits are equal, the result is labelled Servicing.
- If monthly surplus is zero or negative, maximum borrowing is `$0` and repayment is `$0.00`.
- If existing balances exceed `gross annual income × max DTI`, the DTI limit is treated as `$0`.
- The brief asks for an LLM such as Claude or OpenAI, with tool calling. This app supports Claude, OpenAI, and Gemini. Gemini is included because it offers a free API key.
- Chat answers must show the calculator numbers behind the explanation.
- Case 3 Lender A and Lender B use the brief's "Servicing (negative surplus)" label in the UI.

## Stretch goals

The optional stretch goals were **not** completed:

- No 10-question AI evaluation set or scoring script
- No per-call AI logging of prompt version, tools, response time, and token cost
- No admin screen to add or edit lender rules
- No PDF export of a scenario comparison

Lender rules can still be changed in the database. The runtime calculator will pick up those rows without a code change.

## Known gaps and next steps

- A 5-minute demo video is still to record.
- Stretch goals above are the main extras left for more time.
- Render free hosting can cold-start. A paid instance would make the first live request faster.
- Chat quality still depends on the selected model following the tool-calling instructions. The calculator numbers themselves come from NestJS.

## Reference checks

Use the Case 1, Case 2, and Case 3 buttons in the UI. The expected results are the ones in the table above.

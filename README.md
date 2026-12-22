# ClearCap

ClearCap is a borrowing-power calculator for mortgage brokers. A broker enters one client scenario, compares how much Lender A, Lender B, and Lender C will lend, saves the scenario, and can ask an assistant questions about the result. The assistant calls the same NestJS calculator, so the numbers stay consistent.

## 1. Overview

A broker enters income, rental income, living expenses, existing debts, credit card limits, dependants, and loan term.

The API calculates borrowing power for three lenders, shows which limit applied, and returns a breakdown of the figures. Saved scenarios can be reopened, renamed, recalculated, or deleted.

**Target users:** mortgage brokers reviewing a client scenario.

## 2. Key features

- **Client assessment:** enter household, income, expenses, liabilities, and loan term. **Reset to example values** restores Case 1.
- **Multi-lender comparison:** compare Lender A, B, and C using each lender's own rules.
- **Calculation breakdown:** servicing limit, DTI limit, monthly repayment, expenses used, and surplus.
- **Scenario management:** save, reopen, rename, recalculate, copy, and delete scenarios. Each list row shows the highest maximum and the household.
- **AI assistant:** ask what-if questions. Answers include a calculator table of the limits, the change, and why the numbers differ. **Clear chat** empties the conversation. The model calls `calculate_borrowing_power` instead of inventing amounts.
- **PDF export:** download a comparison of the current scenario.
- **AI call logging:** each model call writes prompt version, tools, response time, token counts, and estimated cost. API keys are not logged.
- **Live indicator:** the header checks `/health` and offers **Start server** if the API is asleep.

## 3. Technology stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | NestJS, TypeScript, REST |
| Database | PostgreSQL, Prisma |
| AI | Gemini, OpenAI, or Anthropic, selected with `AI_PROVIDER` |
| Testing | Vitest |
| Local services | Docker Compose |
| CI | GitHub Actions |

## 4. Live app

- Front end: https://clear-cap.vercel.app
- API: https://clearcap-0vt5.onrender.com
- Health check: https://clearcap-0vt5.onrender.com/health

The Render free instance can take up to 2 minutes to wake on the first request. The header shows **Live** when `/health` returns `{ "status": "ok" }`. If the API is asleep, click **Start server** and wait until the indicator turns Live.

The live URLs currently serve the last deployed build. The latest local work, including the wider two-column form, lender comparison cards, saved-scenario list, **Export PDF**, AI call logging, and the Live / Start server control, is in this repo and still needs to be committed and deployed before reviewers will see it on those URLs. Until then, use the local steps below.

Reviewers can check the brief on the current local app, and on the live site after the next deploy:

1. If the header shows **Offline**, click **Start server** and wait for **Live**.
2. Click **Case 1**. Expect Lender A `$579,000` / `$3,504.97`, Lender B `$554,000` / `$3,282.43`, Lender C `$607,000` / `$3,753.21`. Lender C is highlighted.
3. Click **Case 2**. Expect Lender A `$935,000` (DTI), Lender B `$926,000` (Servicing), Lender C `$935,000` (DTI). Lender A and Lender C are both highlighted.
4. Click **Case 3**. Expect Lender A `$0`, Lender B `$0`, Lender C `$6,000` / `$37.10`. Case 3 labels A and B as servicing with negative surplus.
5. Enter `-100` as net monthly income and calculate. Expect `Net monthly income cannot be negative.` Previous results should clear.
6. Save a named scenario, reopen it, change the name or a field, and update it. **Save Copy** keeps the original and adds a new row. Delete is available from the list.
7. Ask `Why can this client borrow more from Lender C?`. The answer should show a calculator table of each lender maximum, then explain the difference, for example Lender C using a lower living-expense floor. Ask the `$5,000` card-limit question and expect current limit, new limit, and change for each lender. Ask `What if they paid off the car loan?` on Case 1 and expect a note that repayments are already `$0`, without a lender-difference section. **Clear chat** removes the conversation.
8. Click **Export PDF** on a calculated scenario. The downloaded file should list the client inputs and all three lender results.
9. Change a field, then click **Reset to example values**. The form should return to Case 1 and Lender C should show `$607,000`.

## 5. Architecture

```text
                 Broker
                    |
                    v
            Next.js frontend
                    |
               REST API
                    |
                    v
              NestJS backend
                    |
        ---------------------------------
        |               |               |
        v               v               v
   Calculator        Prisma         AI provider
        |               |          Gemini / OpenAI / Claude
        |               v               |
        |          PostgreSQL           |
        |                               |
        <-------- tool call ------------
              calculate_borrowing_power
```

### Calculation flow

1. The frontend validates the client form and sends the inputs to NestJS.
2. NestJS loads Lender A, B, and C rules from PostgreSQL.
3. The calculator evaluates servicing and DTI for each lender.
4. The API returns maximum borrowing, the limit that applied, monthly repayment, and the breakdown.
5. The frontend displays the comparison and highlights the highest result.

### Calculation approach

For each lender:

- Living expenses used are the higher of declared expenses and that lender's minimum.
- Monthly surplus is net income plus shaded rental income, minus expenses, existing repayments, and credit-card commitment.
- **Servicing limit** is the loan the surplus can support at the lender rate plus the assessment buffer.
- **DTI limit** is `gross annual income × max DTI − existing loan balances`, floored at `$0`.

```text
Maximum borrowing = MIN(Servicing Limit, DTI Limit)
Final amount      = FLOOR(Maximum borrowing / 1000) * 1000
```

The displayed monthly repayment uses the lender's actual interest rate, not the buffered assessment rate. If surplus is zero or negative, maximum borrowing is `$0`.

## 6. Design decisions and trade-offs

### Backend-owned calculator

All borrowing-power maths lives in NestJS. The Next.js app collects inputs and displays API results.

**Why:** one source of truth for the UI, saved scenarios, and the AI tool.

**Trade-off:** every calculation needs a round trip to the API.

### Database-driven lender rules

Lender rates, buffers, expense floors, rental shading, card commitment, and DTI caps are stored in PostgreSQL and seeded from `apps/api/prisma/seed.mjs`.

**Why:** a lender can be added or edited as a database row. Runtime calculations read `LendersService`.

**Trade-off:** migrations and seed data have to stay in sync with the calculator inputs. There is no admin screen yet.

### Saved scenarios store inputs and last results

Reopening a scenario recalculates from the stored inputs, so the numbers stay current if lender rules change. The list shows the highest maximum and household, for example `Max $935,000 · Couple, 2 dep.`

**Why:** a broker can reopen a client later and still see current lender maths.

**Trade-off:** a reopened scenario can change if the database rules change after the original save.

### Validation on the form and the API

The form gives immediate field errors. The API validates again with Zod.

**Why:** a bad request cannot skip the UI. Messages name the field and the rule, for example `Number of dependants must be a whole number.`

### AI tool calling

The assistant may change only the inputs a question is about. NestJS still does the maths. `AI_PROVIDER` can be `gemini`, `openai`, or `anthropic`.

**Why:** the model explains results; it does not invent borrowing amounts. If the key is missing or the model times out, chat returns a clear error and the calculator keeps working.

**Trade-off:** chat quality depends on the selected provider. The calculator does not.

### Other choices

- The UI is an original broker workspace: one client form, a lender comparison, saved scenarios, PDF export, and chat. It is inspired by Quickli's one-input, many-lenders layout.
- Vitest is used because the NestJS app is ESM. The brief allows Jest or Vitest.
- GitHub Actions installs, migrates, seeds, tests, builds, and builds the API Docker image. On `main`, it can trigger Render and Vercel deploy hooks when those repository secrets exist.

## 7. Run locally

Requirements: Node.js 22, pnpm, and Docker.

### Step 1: Start PostgreSQL

```bash
docker compose up -d db
```

### Step 2: Install dependencies

```bash
pnpm install
```

### Step 3: Configure environment variables

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

The API reads `DATABASE_URL` from `apps/api/.env`. The default local value points at the Docker Postgres container:

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/clearcap
```

The web app reads `NEXT_PUBLIC_API_URL` from `apps/web/.env.local`. The default local value is `http://localhost:3001`.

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

`AI_PROVIDER` also accepts the aliases `claude` and `google`. Gemini can use `GEMINI_API_KEY` or `GOOGLE_API_KEY`. Optional model overrides are `GEMINI_MODEL`, `OPENAI_MODEL`, and `ANTHROPIC_MODEL`.

Keep API keys and the database URL on the server. Do not put them in the Next.js app. Do not commit `.env` or `.env.local`.

### Step 4: Apply migrations and seed lenders

```bash
pnpm --filter api exec prisma migrate deploy
pnpm --filter api exec prisma db seed
```

### Step 5: Start the app

```bash
pnpm dev
```

- Front end: http://localhost:3000
- API: http://localhost:3001
- Health check: http://localhost:3001/health

To run the API in Docker as well:

```bash
docker compose up --build
```

## 8. Tests

```bash
pnpm test
```

This runs:

- unit tests for all 9 official reference rows in the assignment table
- extra calculator edge cases: declared expenses above the lender minimum, zero surplus, DTI caps, negative DTI, shorter terms, rental shading, large card limits, no income, and rounding
- provider-factory checks for Gemini, OpenAI, and Claude
- AI logging checks for prompt version, tools called, response time, and estimated token cost, without writing API keys
- API checks that `/health` returns ok and `/calculations` returns the same 9 reference rows
- API checks for invalid input: negative income, negative card limits, fractional dependants, unknown applicant type, missing income, loan term `0`, loan term `41`, amounts above `$50,000,000`, more than 20 dependants, and net monthly income higher than gross annual income
- scenario save, list, reopen, edit, delete, and a missing scenario name
- chat failure when the AI key is missing, while `/calculations` still works

Lint and production builds:

```bash
pnpm lint
pnpm build
```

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

Use the Case 1, Case 2, and Case 3 buttons in the UI. The expected results are the ones in this table.

## 9. How AI tools were used

Cursor was used as a development assistant.

### What AI tools helped with

- Scaffolding the monorepo, NestJS modules, Prisma schema, and Next.js UI
- Drafting calculator, scenario, chat, Docker, and GitHub Actions code
- Writing tests and documentation

### What was reviewed and changed

- Calculator formulas and rounding were rewritten until all 9 reference rows matched the brief.
- Runtime lender constants were removed from application code so calculations read PostgreSQL.
- Chat was kept behind a provider factory so Gemini, OpenAI, or Claude can be selected with env vars.

### What was thrown away

- Hard-coded runtime lender rules
- A Gemini-only design
- Generated code that put calculation logic in the front end

## 10. Assumptions

- Loan term defaults to 30 years and must be a whole number from 1 to 40. The brief does not give a maximum term.
- Money amounts must be between `$0` and `$50,000,000`. Dependants must be a whole number from 0 to 20. Net monthly income × 12 cannot exceed gross annual income.
- If servicing and DTI limits are equal, the result is labelled Servicing.
- If monthly surplus is zero or negative, maximum borrowing is `$0` and repayment is `$0.00`.
- If existing balances exceed `gross annual income × max DTI`, the DTI limit is treated as `$0`.
- The brief asks for an LLM such as Claude or OpenAI, with tool calling. This app supports Claude, OpenAI, and Gemini. Gemini is included because it offers a free API key.
- Chat answers must show the calculator numbers behind the explanation.
- Case 3 Lender A and Lender B use the brief's "Servicing (negative surplus)" label in the UI. A `$0` surplus is labelled as zero surplus, not negative.
- Token cost in the AI logs is an estimate from published per-million prices for the default models.
- This is an assignment demo. There is no broker login, and saved scenarios are shared in one workspace.

## 11. Stretch goals

Completed:

- Per-call AI logging of prompt version, tools called, response time, and estimated token cost. Logs stay on the API server and do not include API keys.
- PDF export of a scenario comparison from the results screen.

Not completed:

- No 10-question AI evaluation set or scoring script
- No admin screen to add or edit lender rules

Lender rules can still be changed in the database. The runtime calculator will pick up those rows without a code change.

## 12. Known gaps and next steps

- The remaining stretch goals are the 10-question evaluation set and the lender admin screen.
- Render free hosting can cold-start for up to 2 minutes. A paid instance would make the first live request faster.
- With more time I would add broker accounts, lender-rule versioning, and a larger AI evaluation set.

## 13. Deploy notes

```text
           Browser
              |
              v
       Next.js frontend
           (Vercel)
              |
              v
        NestJS API
           (Render)
              |
        --------------
        |            |
        v            v
   PostgreSQL     AI provider
      (Neon)    Gemini / OpenAI / Claude
```

- API on Render: set `DATABASE_URL`, `WEB_ORIGIN` to the Vercel origin, `AI_PROVIDER`, and the matching model key.
- Front end on Vercel: set `NEXT_PUBLIC_API_URL` to the Render API URL.
- GitHub Actions can trigger deploy hooks when `RENDER_DEPLOY_HOOK` and `VERCEL_DEPLOY_HOOK` are set as repository secrets.

## 14. Project structure

```text
ClearCap/
├── apps/
│   ├── api/                 NestJS calculator, scenarios, chat, Prisma
│   │   ├── prisma/
│   │   ├── src/
│   │   ├── test/
│   │   └── Dockerfile
│   └── web/                 Next.js broker workspace
├── .github/workflows/       CI, tests, optional deploy hooks
├── docker-compose.yml       Local Postgres, optional API container
├── explanation.md           Study notes for the assignment
└── README.md
```

## 15. Disclaimer

ClearCap is an engineering demonstration for a technical assignment. The lender policies are fictional and simplified. The results are not financial advice, a loan approval, or a substitute for a lender's own assessment.

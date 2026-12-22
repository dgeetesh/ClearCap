# ClearCap

Borrowing power calculator for the Full-Stack AI Engineer take-home. A broker enters one client scenario and compares how much Lender A, Lender B, and Lender C will lend. Scenarios can be saved and reopened. An assistant can answer questions about the current result by calling the same NestJS calculator.

Read [explanation.md](./explanation.md) for the full walkthrough, function-by-function notes, and remaining submission steps.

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

The calculator works without an AI key. Chat needs one provider key in `apps/api/.env`: `GEMINI_API_KEY`, `OPENAI_API_KEY`, or `ANTHROPIC_API_KEY`. Set `AI_PROVIDER` to `gemini`, `openai`, or `anthropic`. Keep those keys on the server. Do not put them in the Next.js app.

To run the API in Docker as well:

```bash
docker compose up --build
```

## Tests

```bash
pnpm test
```

This runs:

- unit tests for the three official reference cases
- extra edge cases: zero surplus, DTI caps, shorter terms, rental shading, large card limits
- API checks for invalid input such as negative income, fractional dependants, and an unknown applicant type
- scenario save, list, reopen, and edit
- chat failure when the AI key is missing, while `/calculations` still works

## Design decisions and trade-offs

- All borrowing-power maths lives in NestJS. The Next.js app only collects inputs and displays API results. The AI tool calls that same calculator, so there is one source of truth.
- Lender rules are stored in PostgreSQL and seeded from `apps/api/prisma/seed.mjs`. Runtime calculations read the database through `LendersService`. Adding a lender is an insert, not a code change.
- Saved scenarios store the original inputs and the last calculated results. Reopening a scenario recalculates from the stored inputs so the numbers stay current if lender rules change.
- Validation happens twice: in the form for immediate feedback, and again in the API so bad requests cannot skip the UI.
- The AI assistant is provider-agnostic. Set `AI_PROVIDER=gemini`, `AI_PROVIDER=openai`, or `AI_PROVIDER=anthropic`. Optional model overrides are `GEMINI_MODEL`, `OPENAI_MODEL`, and `ANTHROPIC_MODEL`. If the key is missing, or the model times out, chat returns a clear error and the calculator keeps working.
- The UI follows a broker workspace pattern: one client form, then a side-by-side lender comparison, saved scenarios, and a scenario chat. It is original branding, inspired by Quickli's one-input, many-lenders layout.
- Vitest is used because the NestJS app is ESM. The brief allows Jest or Vitest.

## How AI tools were used

Cursor was used to scaffold the monorepo, draft the calculator, write tests, build the UI, and add Prisma, scenarios, Docker, and the chat tool loop. The formulas, reference cases, validation rules, and README assumptions were checked against the assignment brief. Any generated code that did not match the required stack or the reference results was changed or removed.

## Assumptions

- Loan term defaults to 30 years and must be a whole number from 1 to 40.
- If servicing and DTI limits are equal, the result is labelled Servicing.
- If monthly surplus is zero or negative, maximum borrowing is `$0`.
- If existing balances exceed `gross annual income × max DTI`, the DTI limit is treated as `$0`.
- The AI assistant uses tool calling. The brief prefers Claude or OpenAI. Gemini is also wired in because it offers a free API key, and the provider can be switched with `AI_PROVIDER`.
- Chat answers must show the calculator numbers behind the explanation.

## Known gaps and next steps

- Live URLs: frontend `https://clear-cap.vercel.app`, API `https://clearcap-0vt5.onrender.com`.
- Chat needs a working provider key on the API host. Gemini is the free option: create a key at https://aistudio.google.com/apikey, set `AI_PROVIDER=gemini` and `GEMINI_API_KEY`, then restart the API. OpenAI still needs prepaid API credit.
- A 5-minute demo video is still to record.

## Reference checks

Use the Case 1, Case 2, and Case 3 buttons in the UI. The expected results are the ones in the assignment brief.

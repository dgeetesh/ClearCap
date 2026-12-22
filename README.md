# ClearCap

Borrowing power calculator for the Full-Stack AI Engineer take-home. A broker enters one client scenario and compares how much Lender A, Lender B, and Lender C will lend.

The current build covers the calculator, validation, results screen, and automated tests. PostgreSQL, saved scenarios, deployment, and the AI assistant are still to do. Those gaps are listed below.

Read [explanation.md](./explanation.md) for the full walkthrough, function-by-function notes, and remaining steps.

## Run locally

Requirements: Node.js 20+ and pnpm.

```bash
pnpm install
pnpm dev
```

- Front end: http://localhost:3000
- API: http://localhost:3001
- Health check: http://localhost:3001/health

Copy the example env files if you want to change ports:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

## Tests

```bash
pnpm test
```

This runs:

- unit tests for the three official reference cases
- extra edge cases: zero surplus, DTI caps, shorter terms, rental shading, large card limits
- API checks for invalid input such as negative income, fractional dependants, and an unknown applicant type

## Design decisions and trade-offs

- All borrowing-power maths lives in NestJS. The Next.js app only collects inputs and displays API results. That keeps one source of truth for the later AI tool call.
- Lender rules currently live in `apps/api/src/lenders/lenders.data.ts`. The calculator already reads them through `LendersService`, so moving them into PostgreSQL should not change the maths. The assignment requires that database move before submission.
- Validation happens twice: in the form for immediate feedback, and again in the API so bad requests cannot skip the UI.
- The UI follows a broker workspace pattern: one client form, then a side-by-side lender comparison and breakdown. It is original branding, inspired by Quickli's one-input, many-lenders layout.
- Vitest is used because the NestJS app is ESM. The brief allows Jest or Vitest.

## How AI tools were used

Cursor was used to scaffold the monorepo, draft the calculator, write tests, and build the first UI. The formulas, reference cases, validation rules, and README assumptions were checked against the assignment brief. Any generated code that did not match the required stack or the reference results was changed or removed.

You should still be able to explain every line in the interview. If a section is unclear, rewrite it in your own words before submitting.

## Assumptions

- Loan term defaults to 30 years and must be a whole number from 1 to 40.
- If servicing and DTI limits are equal, the result is labelled Servicing.
- If monthly surplus is zero or negative, maximum borrowing is `$0`.
- If existing balances exceed `gross annual income × max DTI`, the DTI limit is treated as `$0`.
- The AI assistant will use Claude or OpenAI with tool calling, as the current brief allows.

## Known gaps and next steps

- Store lender rules in PostgreSQL with Prisma migrations and seed data.
- Save, list, reopen, edit, and recalculate named scenarios.
- Package the API in Docker and add GitHub Actions for test, build, and deploy.
- Deploy a live URL.
- Add the "Ask about this scenario" chat, with tool calling, scoped refusals, and failure handling.
- Update this README again after those pieces land, including the live URL.

## Reference checks

Use the Case 1, Case 2, and Case 3 buttons in the UI. The expected results are the ones in the assignment brief.

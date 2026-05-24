# AI Usage Notes

## How AI Was Used

- Converted the assessment prompt into implementation slices.
- Chose a small architecture optimized for local review: Node.js, Express, SQLite, React, Vite.
- Drafted tests first for repository behavior and seed behavior, then implemented to make them pass.
- Used tool feedback from test and build failures to tighten the implementation.

## Corrections Made During Development

- The first backend scaffold used Python, but the requirement was clarified to Node.js. I replaced it before committing and continued with a Node backend.
- A seed test initially expected the wrong deterministic country for a fixture. The test failure exposed the mismatch and the assertion was corrected.
- Vitest initially collected Node backend tests. The Vite test config was narrowed to `src/**/*.test.ts`.
- TypeScript needed the Vite env declaration for `import.meta.env`; `src/vite-env.d.ts` was added.

## Trade-offs

- I used Node's built-in SQLite driver to reduce dependency and installation risk. It is still marked experimental by Node, so a production deployment could switch to `better-sqlite3` or a managed relational database.
- Employee deletion is hard delete for simplicity. In a production HR system I would prefer soft deletes with audit history.
- Authentication and authorization are out of scope for the minimal tool, but HR data would require role-based access control before real use.
- Salary values are stored as integer whole currency units. For payroll-grade systems, compensation modeling should account for decimal minor units, pay periods, bonuses, equity, and exchange rates.


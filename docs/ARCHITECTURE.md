# Architecture Notes

## Product Frame

The primary user is an HR manager who needs fast operational access to employee records and salary benchmarks. The first screen is a workbench rather than a landing page: filters, salary insights, employee table, and add/edit controls are all available without navigation.

## System Shape

```mermaid
flowchart LR
  HR["HR Manager"] --> UI["React UI"]
  UI --> API["Node.js + Express API"]
  API --> Repo["Employee Repository"]
  Repo --> DB[("SQLite")]
  Seed["Seed Script"] --> DB
```

## Backend

- `backend/server.js` owns the HTTP API and error mapping.
- `backend/employeeRepository.js` owns validation, CRUD, filtering, and insights queries.
- `backend/db.js` owns SQLite connection setup and schema migration.
- Node's built-in `node:sqlite` driver keeps local setup simple and avoids native npm SQLite compilation during assessment review.

## Frontend

- `src/main.tsx` is a single-page HR workbench.
- `src/api.ts` contains the API client and shared types.
- `src/metrics.ts` contains pure presentation calculations covered by tests.
- The UI intentionally uses dense tables and compact metric panels because HR operations tools are used repeatedly for scanning, comparison, and updates.

## API

- `GET /api/employees` with `country`, `job_title`, `search`, `limit`, `offset`
- `POST /api/employees`
- `GET /api/employees/:id`
- `PUT /api/employees/:id`
- `DELETE /api/employees/:id`
- `GET /api/insights/salary?country=...&job_title=...`
- `GET /api/meta`

## Testing Strategy

The backend tests exercise the core data behavior against an in-memory SQLite database. This keeps the tests deterministic and fast while still covering real SQL queries.

The frontend test covers pure salary display logic. I kept UI tests narrow to avoid brittle DOM assertions at this stage; the highest-risk behavior is in backend validation, querying, and seeding.


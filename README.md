# Salary Management Tool

A minimal salary management system for HR teams managing a 10,000 person organization.

## Stack

- Backend: Node.js + Express with SQLite
- UI: React + Vite + TypeScript
- Tests: Node `node:test` for backend core behavior, Vitest for frontend calculations

## Quick Start

```bash
npm install
npm run seed
npm run dev
```

The API runs at `http://localhost:8000` and the UI runs at `http://localhost:5173`.

## Useful Commands

```bash
npm test
npm run test:backend
npm run test:frontend
npm run seed
npm run api
npm run ui
```

## Assessment Artifacts

- [Architecture notes](docs/ARCHITECTURE.md)
- [AI usage notes](docs/AI_USAGE.md)
- [Performance notes](docs/PERFORMANCE.md)

## Deployment Notes

For a public deployment, host the Node API and static Vite build together or separately:

```bash
npm run build
npm run seed
PORT=8000 npm run api
```

Set `VITE_API_BASE_URL` during UI build if the API is hosted on a different origin.

## Product Scope

The HR manager can add, view, edit, and delete employees, filter by country, job title, and search text, and inspect salary metrics by country and job title.

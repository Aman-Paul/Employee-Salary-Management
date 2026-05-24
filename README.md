# Salary Management Tool

A minimal salary management system for HR teams managing a 10,000 person organization.

## Stack

- Backend: Node.js + Express with SQLite
- UI: React + Vite + TypeScript
- Tests: Python `unittest` for backend core behavior, Vitest for frontend calculations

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

## Product Scope

The HR manager can add, view, edit, and delete employees, filter by country, job title, and search text, and inspect salary metrics by country and job title.

import { DatabaseSync } from "node:sqlite";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));

export const defaultDbPath = join(rootDir, "data", "salary_management.sqlite");

export const schema = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  job_title TEXT NOT NULL,
  country TEXT NOT NULL,
  department TEXT NOT NULL,
  salary INTEGER NOT NULL CHECK (salary >= 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  employment_status TEXT NOT NULL DEFAULT 'Active',
  hired_on TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_employees_country ON employees(country);
CREATE INDEX IF NOT EXISTS idx_employees_country_job ON employees(country, job_title);
CREATE INDEX IF NOT EXISTS idx_employees_name ON employees(full_name);
`;

export function openDatabase(path = defaultDbPath) {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys = ON");
  return db;
}

export function migrate(db) {
  db.exec(schema);
}


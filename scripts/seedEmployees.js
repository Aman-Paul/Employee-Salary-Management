import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { defaultDbPath, migrate, openDatabase } from "../backend/db.js";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const firstNamesPath = join(rootDir, "data", "first_names.txt");
const lastNamesPath = join(rootDir, "data", "last_names.txt");

const countries = [
  { name: "United States", currency: "USD", multiplier: 1.15 },
  { name: "India", currency: "INR", multiplier: 0.45 },
  { name: "United Kingdom", currency: "GBP", multiplier: 0.92 },
  { name: "Germany", currency: "EUR", multiplier: 0.88 },
  { name: "Canada", currency: "CAD", multiplier: 0.82 },
  { name: "Australia", currency: "AUD", multiplier: 0.8 },
  { name: "Singapore", currency: "SGD", multiplier: 0.86 },
  { name: "Brazil", currency: "BRL", multiplier: 0.42 },
];

const roles = [
  { title: "Software Engineer", department: "Engineering", baseSalary: 118000 },
  { title: "Senior Software Engineer", department: "Engineering", baseSalary: 152000 },
  { title: "Staff Engineer", department: "Engineering", baseSalary: 192000 },
  { title: "Product Manager", department: "Product", baseSalary: 142000 },
  { title: "Product Designer", department: "Design", baseSalary: 120000 },
  { title: "Data Analyst", department: "Analytics", baseSalary: 105000 },
  { title: "Sales Manager", department: "Sales", baseSalary: 112000 },
  { title: "Customer Success Manager", department: "Customer Success", baseSalary: 97000 },
  { title: "People Partner", department: "People", baseSalary: 104000 },
  { title: "Finance Manager", department: "Finance", baseSalary: 116000 },
];

const statuses = ["Active", "Active", "Active", "Active", "On Leave", "Terminated"];

export function loadNames(path) {
  return readFileSync(path, "utf8")
    .split(/\r?\n/)
    .map((name) => name.trim())
    .filter(Boolean);
}

export function buildEmployee(index, firstNames, lastNames) {
  if (firstNames.length * lastNames.length <= index) {
    throw new Error("Not enough first/last name combinations for requested employee count");
  }

  const role = roles[index % roles.length];
  const country = countries[(index * 7) % countries.length];
  const variance = ((index * 37) % 31) - 15;
  const salary = Math.round(role.baseSalary * country.multiplier + variance * 1250);
  const hiredYear = 2016 + (index % 9);
  const hiredMonth = String((index % 12) + 1).padStart(2, "0");
  const hiredDay = String((index % 27) + 1).padStart(2, "0");

  return {
    full_name: `${firstNames[index % firstNames.length]} ${
      lastNames[Math.floor(index / firstNames.length) % lastNames.length]
    }`,
    job_title: role.title,
    country: country.name,
    department: role.department,
    salary: Math.max(salary, 1000),
    currency: country.currency,
    employment_status: statuses[index % statuses.length],
    hired_on: `${hiredYear}-${hiredMonth}-${hiredDay}`,
  };
}

export function seedEmployees({ db, count = 10000, firstNames, lastNames }) {
  migrate(db);
  const insert = db.prepare(
    `
    INSERT INTO employees (
      full_name, job_title, country, department, salary,
      currency, employment_status, hired_on
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `,
  );

  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec("DELETE FROM employees");
    db.exec("DELETE FROM sqlite_sequence WHERE name = 'employees'");
    for (let index = 0; index < count; index += 1) {
      const employee = buildEmployee(index, firstNames, lastNames);
      insert.run(
        employee.full_name,
        employee.job_title,
        employee.country,
        employee.department,
        employee.salary,
        employee.currency,
        employee.employment_status,
        employee.hired_on,
      );
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function runSeed({ dbPath = defaultDbPath, count = 10000 } = {}) {
  mkdirSync(dirname(dbPath), { recursive: true });
  const db = openDatabase(dbPath);
  const firstNames = loadNames(firstNamesPath);
  const lastNames = loadNames(lastNamesPath);
  const startedAt = performance.now();
  seedEmployees({ db, count, firstNames, lastNames });
  const durationMs = Math.round(performance.now() - startedAt);
  console.log(`Seeded ${count.toLocaleString()} employees in ${durationMs}ms`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runSeed({ count: Number(process.env.SEED_COUNT) || 10000 });
}


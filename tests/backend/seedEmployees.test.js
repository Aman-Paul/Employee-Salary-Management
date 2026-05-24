import assert from "node:assert/strict";
import { test } from "node:test";
import { migrate, openDatabase } from "../../backend/db.js";
import { buildEmployee, seedEmployees } from "../../scripts/seedEmployees.js";

const firstNames = ["Ada", "Grace", "Katherine"];
const lastNames = ["Lovelace", "Hopper", "Johnson"];

test("builds deterministic employee records from first and last names", () => {
  const employee = buildEmployee(4, firstNames, lastNames);

  assert.equal(employee.full_name, "Grace Hopper");
  assert.equal(employee.job_title, "Product Designer");
  assert.equal(employee.country, "Canada");
  assert.equal(employee.hired_on, "2020-05-05");
});

test("seeds employees in a replaceable batch", () => {
  const db = openDatabase(":memory:");
  migrate(db);

  seedEmployees({ db, count: 6, firstNames, lastNames });
  seedEmployees({ db, count: 4, firstNames, lastNames });

  const count = db.prepare("SELECT COUNT(*) AS count FROM employees").get().count;
  const firstEmployee = db.prepare("SELECT * FROM employees WHERE id = 1").get();

  assert.equal(count, 4);
  assert.equal(firstEmployee.full_name, "Ada Lovelace");
});

test("fails fast when name combinations cannot satisfy the requested count", () => {
  const db = openDatabase(":memory:");
  migrate(db);

  assert.throws(() => seedEmployees({ db, count: 10, firstNames, lastNames }), /Not enough/);
});

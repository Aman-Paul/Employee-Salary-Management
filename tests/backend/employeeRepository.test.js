import assert from "node:assert/strict";
import { test } from "node:test";
import { migrate, openDatabase } from "../../backend/db.js";
import { EmployeeRepository, ValidationError } from "../../backend/employeeRepository.js";

function createRepository() {
  const db = openDatabase(":memory:");
  migrate(db);
  return new EmployeeRepository(db);
}

const baseEmployee = {
  full_name: "Ada Lovelace",
  job_title: "Staff Engineer",
  country: "United Kingdom",
  department: "Engineering",
  salary: 185000,
  hired_on: "2022-03-01",
};

test("creates, lists, updates, and deletes an employee", () => {
  const repository = createRepository();
  const employee = repository.create(baseEmployee);

  assert.equal(employee.full_name, "Ada Lovelace");
  assert.equal(repository.list().total, 1);

  const updated = repository.update(employee.id, {
    ...baseEmployee,
    job_title: "Principal Engineer",
    salary: 205000,
  });

  assert.equal(updated.job_title, "Principal Engineer");
  repository.delete(employee.id);
  assert.equal(repository.list().total, 0);
});

test("filters and paginates employees", () => {
  const repository = createRepository();
  [
    ["Asha Rao", "Product Manager", "India"],
    ["Ben Smith", "Product Manager", "United States"],
    ["Chloe Kim", "Designer", "India"],
  ].forEach(([fullName, jobTitle, country]) => {
    repository.create({
      full_name: fullName,
      job_title: jobTitle,
      country,
      department: "Product",
      salary: 100000,
      hired_on: "2021-01-01",
    });
  });

  const page = repository.list({ country: "India", limit: 1, offset: 1 });

  assert.equal(page.total, 2);
  assert.equal(page.items.length, 1);
});

test("rejects invalid employee payloads", () => {
  const repository = createRepository();

  assert.throws(
    () => repository.create({ ...baseEmployee, salary: -1 }),
    (error) => error instanceof ValidationError && error.message === "Salary cannot be negative",
  );
});

test("returns salary insights by country and job title", () => {
  const repository = createRepository();
  [
    ["Ada Lovelace", "Engineer", "United Kingdom", "Engineering", 100000],
    ["Alan Turing", "Engineer", "United Kingdom", "Engineering", 200000],
    ["Mary Seacole", "People Partner", "United Kingdom", "People", 50000],
    ["Katherine Johnson", "Engineer", "United States", "Engineering", 300000],
  ].forEach(([fullName, jobTitle, country, department, salary]) => {
    repository.create({
      full_name: fullName,
      job_title: jobTitle,
      country,
      department,
      salary,
      hired_on: "2020-01-01",
    });
  });

  const insights = repository.salaryInsights({
    country: "United Kingdom",
    job_title: "Engineer",
  });

  assert.equal(insights.employee_count, 3);
  assert.equal(insights.min_salary, 50000);
  assert.equal(insights.max_salary, 200000);
  assert.equal(insights.avg_salary, 116666.67);
  assert.equal(insights.job_title_average.avg_salary, 150000);
  assert.equal(insights.department_breakdown[0].department, "Engineering");
});


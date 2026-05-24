const VALID_STATUSES = new Set(["Active", "On Leave", "Terminated"]);
const MAX_PAGE_SIZE = 100;

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}

export function validateEmployee(payload) {
  const required = ["full_name", "job_title", "country", "department", "salary", "hired_on"];
  const missing = required.filter((field) => payload[field] === undefined || payload[field] === "");
  if (missing.length > 0) {
    throw new ValidationError(`Missing required fields: ${missing.join(", ")}`);
  }

  const salary = Number(payload.salary);
  if (!Number.isInteger(salary)) {
    throw new ValidationError("Salary must be a whole number");
  }
  if (salary < 0) {
    throw new ValidationError("Salary cannot be negative");
  }

  const status = String(payload.employment_status ?? "Active").trim();
  if (!VALID_STATUSES.has(status)) {
    throw new ValidationError("Employment status is invalid");
  }

  const hiredOn = String(payload.hired_on).trim();
  if (Number.isNaN(Date.parse(`${hiredOn}T00:00:00Z`)) || !/^\d{4}-\d{2}-\d{2}$/.test(hiredOn)) {
    throw new ValidationError("Hired date must use YYYY-MM-DD");
  }

  const currency = String(payload.currency ?? "USD").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new ValidationError("Currency must be a 3-letter code");
  }

  return {
    full_name: String(payload.full_name).trim(),
    job_title: String(payload.job_title).trim(),
    country: String(payload.country).trim(),
    department: String(payload.department).trim(),
    salary,
    currency,
    employment_status: status,
    hired_on: hiredOn,
  };
}

export class EmployeeRepository {
  constructor(db) {
    this.db = db;
  }

  create(payload) {
    const employee = validateEmployee(payload);
    const result = this.db
      .prepare(
        `
        INSERT INTO employees (
          full_name, job_title, country, department, salary,
          currency, employment_status, hired_on
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      )
      .run(
        employee.full_name,
        employee.job_title,
        employee.country,
        employee.department,
        employee.salary,
        employee.currency,
        employee.employment_status,
        employee.hired_on,
      );

    return this.get(Number(result.lastInsertRowid));
  }

  get(id) {
    const employee = this.db.prepare("SELECT * FROM employees WHERE id = ?").get(id);
    if (!employee) {
      throw new Error("Employee not found");
    }
    return employee;
  }

  update(id, payload) {
    const employee = validateEmployee(payload);
    const result = this.db
      .prepare(
        `
        UPDATE employees
        SET full_name = ?, job_title = ?, country = ?, department = ?,
            salary = ?, currency = ?, employment_status = ?, hired_on = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      )
      .run(
        employee.full_name,
        employee.job_title,
        employee.country,
        employee.department,
        employee.salary,
        employee.currency,
        employee.employment_status,
        employee.hired_on,
        id,
      );

    if (result.changes === 0) {
      throw new Error("Employee not found");
    }
    return this.get(id);
  }

  delete(id) {
    const result = this.db.prepare("DELETE FROM employees WHERE id = ?").run(id);
    if (result.changes === 0) {
      throw new Error("Employee not found");
    }
  }

  list({ country, job_title: jobTitle, search, limit = 25, offset = 0 } = {}) {
    const pageSize = Math.min(Math.max(Number(limit) || 25, 1), MAX_PAGE_SIZE);
    const pageOffset = Math.max(Number(offset) || 0, 0);
    const filters = [];
    const params = [];

    if (country) {
      filters.push("country = ?");
      params.push(country);
    }
    if (jobTitle) {
      filters.push("job_title = ?");
      params.push(jobTitle);
    }
    if (search) {
      filters.push("(full_name LIKE ? OR job_title LIKE ? OR department LIKE ?)");
      const token = `%${search}%`;
      params.push(token, token, token);
    }

    const where = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";
    const total = this.db.prepare(`SELECT COUNT(*) AS total FROM employees ${where}`).get(...params)
      .total;
    const items = this.db
      .prepare(
        `
        SELECT * FROM employees
        ${where}
        ORDER BY full_name ASC, id ASC
        LIMIT ? OFFSET ?
      `,
      )
      .all(...params, pageSize, pageOffset);

    return { items, total, limit: pageSize, offset: pageOffset };
  }

  countries() {
    return this.db
      .prepare("SELECT DISTINCT country FROM employees ORDER BY country ASC")
      .all()
      .map((row) => row.country);
  }

  jobTitles() {
    return this.db
      .prepare("SELECT DISTINCT job_title FROM employees ORDER BY job_title ASC")
      .all()
      .map((row) => row.job_title);
  }

  salaryInsights({ country, job_title: jobTitle }) {
    if (!country) {
      throw new ValidationError("Country is required");
    }

    const countryStats = this.db
      .prepare(
        `
        SELECT
          COUNT(*) AS employee_count,
          MIN(salary) AS min_salary,
          MAX(salary) AS max_salary,
          AVG(salary) AS avg_salary,
          SUM(CASE WHEN employment_status = 'Active' THEN 1 ELSE 0 END) AS active_count
        FROM employees
        WHERE country = ?
      `,
      )
      .get(country);

    const departmentBreakdown = this.db
      .prepare(
        `
        SELECT department, COUNT(*) AS employee_count, AVG(salary) AS avg_salary
        FROM employees
        WHERE country = ?
        GROUP BY department
        ORDER BY employee_count DESC, department ASC
        LIMIT 5
      `,
      )
      .all(country)
      .map((row) => ({
        department: row.department,
        employee_count: row.employee_count,
        avg_salary: roundCurrency(row.avg_salary),
      }));

    let jobTitleAverage = null;
    if (jobTitle) {
      const jobStats = this.db
        .prepare(
          `
          SELECT AVG(salary) AS avg_salary, COUNT(*) AS employee_count
          FROM employees
          WHERE country = ? AND job_title = ?
        `,
        )
        .get(country, jobTitle);
      jobTitleAverage = {
        job_title: jobTitle,
        employee_count: jobStats.employee_count,
        avg_salary: roundCurrency(jobStats.avg_salary),
      };
    }

    return {
      country,
      employee_count: countryStats.employee_count,
      active_count: countryStats.active_count ?? 0,
      min_salary: countryStats.min_salary,
      max_salary: countryStats.max_salary,
      avg_salary: roundCurrency(countryStats.avg_salary),
      job_title_average: jobTitleAverage,
      department_breakdown: departmentBreakdown,
    };
  }
}

function roundCurrency(value) {
  return value === null || value === undefined ? null : Math.round(Number(value) * 100) / 100;
}


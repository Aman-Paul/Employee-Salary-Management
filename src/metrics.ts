import type { Employee, SalaryInsights } from "./api";

export function formatMoney(value: number | null | undefined, currency = "USD") {
  if (value === null || value === undefined) {
    return "N/A";
  }
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export function salaryRangeLabel(insights: SalaryInsights | null, currency: string) {
  if (!insights || insights.min_salary === null || insights.max_salary === null) {
    return "N/A";
  }
  return `${formatMoney(insights.min_salary, currency)} - ${formatMoney(
    insights.max_salary,
    currency,
  )}`;
}

export function activeRate(insights: SalaryInsights | null) {
  if (!insights || insights.employee_count === 0) {
    return 0;
  }
  return Math.round((insights.active_count / insights.employee_count) * 100);
}

export function currencyForCountry(employees: Employee[], country: string) {
  return employees.find((employee) => employee.country === country)?.currency ?? "USD";
}


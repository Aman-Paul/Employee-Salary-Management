import { describe, expect, it } from "vitest";
import { activeRate, currencyForCountry, salaryRangeLabel } from "./metrics";
import type { SalaryInsights } from "./api";

const insights: SalaryInsights = {
  country: "India",
  employee_count: 8,
  active_count: 6,
  min_salary: 50000,
  max_salary: 120000,
  avg_salary: 80000,
  job_title_average: null,
  department_breakdown: [],
};

describe("salary UI metrics", () => {
  it("formats a salary range for the selected country", () => {
    expect(salaryRangeLabel(insights, "INR")).toBe("₹50,000 - ₹120,000");
  });

  it("calculates active employee rate", () => {
    expect(activeRate(insights)).toBe(75);
  });

  it("uses employee data to infer display currency", () => {
    expect(
      currencyForCountry(
        [
          {
            id: 1,
            full_name: "Ada Lovelace",
            job_title: "Engineer",
            country: "United Kingdom",
            department: "Engineering",
            salary: 100000,
            currency: "GBP",
            employment_status: "Active",
            hired_on: "2020-01-01",
          },
        ],
        "United Kingdom",
      ),
    ).toBe("GBP");
  });
});


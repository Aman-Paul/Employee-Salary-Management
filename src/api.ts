export type Employee = {
  id: number;
  full_name: string;
  job_title: string;
  country: string;
  department: string;
  salary: number;
  currency: string;
  employment_status: "Active" | "On Leave" | "Terminated";
  hired_on: string;
  created_at?: string;
  updated_at?: string;
};

export type EmployeePayload = Omit<Employee, "id" | "created_at" | "updated_at">;

export type EmployeeListResponse = {
  items: Employee[];
  total: number;
  limit: number;
  offset: number;
};

export type SalaryInsights = {
  country: string;
  employee_count: number;
  active_count: number;
  min_salary: number | null;
  max_salary: number | null;
  avg_salary: number | null;
  job_title_average: {
    job_title: string;
    employee_count: number;
    avg_salary: number | null;
  } | null;
  department_breakdown: Array<{
    department: string;
    employee_count: number;
    avg_salary: number;
  }>;
};

export type MetaResponse = {
  countries: string[];
  job_titles: string[];
};

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...init?.headers },
    ...init,
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error ?? "Request failed");
  }
  return payload as T;
}

export function listEmployees(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  });
  return request<EmployeeListResponse>(`/api/employees?${search.toString()}`);
}

export function createEmployee(payload: EmployeePayload) {
  return request<Employee>("/api/employees", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateEmployee(id: number, payload: EmployeePayload) {
  return request<Employee>(`/api/employees/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteEmployee(id: number) {
  return request<{ deleted: true }>(`/api/employees/${id}`, { method: "DELETE" });
}

export function fetchMeta() {
  return request<MetaResponse>("/api/meta");
}

export function fetchSalaryInsights(country: string, jobTitle?: string) {
  const search = new URLSearchParams({ country });
  if (jobTitle) {
    search.set("job_title", jobTitle);
  }
  return request<SalaryInsights>(`/api/insights/salary?${search.toString()}`);
}


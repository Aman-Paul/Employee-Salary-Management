import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BarChart3,
  BriefcaseBusiness,
  Check,
  Edit3,
  Plus,
  RefreshCcw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  createEmployee,
  deleteEmployee,
  fetchMeta,
  fetchSalaryInsights,
  listEmployees,
  updateEmployee,
  type Employee,
  type EmployeePayload,
  type MetaResponse,
  type SalaryInsights,
} from "./api";
import { activeRate, currencyForCountry, formatMoney, salaryRangeLabel } from "./metrics";
import "./styles.css";

const emptyForm: EmployeePayload = {
  full_name: "",
  job_title: "",
  country: "",
  department: "",
  salary: 0,
  currency: "USD",
  employment_status: "Active",
  hired_on: new Date().toISOString().slice(0, 10),
};

function App() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [total, setTotal] = useState(0);
  const [meta, setMeta] = useState<MetaResponse>({ countries: [], job_titles: [] });
  const [insights, setInsights] = useState<SalaryInsights | null>(null);
  const [selectedCountry, setSelectedCountry] = useState("United States");
  const [selectedJobTitle, setSelectedJobTitle] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeePayload>(emptyForm);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const pageSize = 25;
  const currency = useMemo(
    () => currencyForCountry(employees, selectedCountry),
    [employees, selectedCountry],
  );

  async function refresh(nextOffset = offset) {
    setBusy(true);
    setError("");
    try {
      const [list, metadata] = await Promise.all([
        listEmployees({
          country: selectedCountry,
          job_title: selectedJobTitle,
          search,
          limit: pageSize,
          offset: nextOffset,
        }),
        fetchMeta(),
      ]);
      setEmployees(list.items);
      setTotal(list.total);
      setMeta(metadata);
      setOffset(nextOffset);

      const country = selectedCountry || metadata.countries[0];
      if (country) {
        setSelectedCountry(country);
        setInsights(await fetchSalaryInsights(country, selectedJobTitle || undefined));
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refresh(0);
  }, [selectedCountry, selectedJobTitle]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (editing) {
        await updateEmployee(editing.id, form);
      } else {
        await createEmployee(form);
      }
      setEditing(null);
      setForm(emptyForm);
      await refresh(0);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to save employee");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(employee: Employee) {
    setBusy(true);
    setError("");
    try {
      await deleteEmployee(employee.id);
      await refresh(Math.max(offset - (employees.length === 1 ? pageSize : 0), 0));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to delete employee");
    } finally {
      setBusy(false);
    }
  }

  function startEditing(employee: Employee) {
    setEditing(employee);
    setForm({
      full_name: employee.full_name,
      job_title: employee.job_title,
      country: employee.country,
      department: employee.department,
      salary: employee.salary,
      currency: employee.currency,
      employment_status: employee.employment_status,
      hired_on: employee.hired_on,
    });
  }

  return (
    <main>
      <header className="topbar">
        <div>
          <p className="eyebrow">HR Operations</p>
          <h1>Salary Management</h1>
        </div>
        <button className="iconButton" onClick={() => void refresh()} title="Refresh">
          <RefreshCcw size={18} />
        </button>
      </header>

      {error ? <div className="alert">{error}</div> : null}

      <section className="filters">
        <label>
          Country
          <select value={selectedCountry} onChange={(event) => setSelectedCountry(event.target.value)}>
            {meta.countries.map((country) => (
              <option key={country}>{country}</option>
            ))}
          </select>
        </label>
        <label>
          Job title
          <select value={selectedJobTitle} onChange={(event) => setSelectedJobTitle(event.target.value)}>
            <option value="">All job titles</option>
            {meta.job_titles.map((jobTitle) => (
              <option key={jobTitle}>{jobTitle}</option>
            ))}
          </select>
        </label>
        <form
          className="search"
          onSubmit={(event) => {
            event.preventDefault();
            void refresh(0);
          }}
        >
          <Search size={18} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search people, roles, teams" />
        </form>
      </section>

      <section className="metrics">
        <Metric icon={<Users size={18} />} label="Employees" value={String(insights?.employee_count ?? 0)} />
        <Metric icon={<Check size={18} />} label="Active rate" value={`${activeRate(insights)}%`} />
        <Metric icon={<BarChart3 size={18} />} label="Average salary" value={formatMoney(insights?.avg_salary, currency)} />
        <Metric icon={<BriefcaseBusiness size={18} />} label="Salary range" value={salaryRangeLabel(insights, currency)} />
      </section>

      <div className="workspace">
        <section className="panel employeePanel">
          <div className="panelHeader">
            <div>
              <h2>Employees</h2>
              <p>{total.toLocaleString()} records</p>
            </div>
            <button
              className="primary"
              onClick={() => {
                setEditing(null);
                setForm({ ...emptyForm, country: selectedCountry });
              }}
            >
              <Plus size={18} />
              New employee
            </button>
          </div>

          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Country</th>
                  <th>Salary</th>
                  <th>Status</th>
                  <th aria-label="Actions"></th>
                </tr>
              </thead>
              <tbody>
                {employees.map((employee) => (
                  <tr key={employee.id}>
                    <td>
                      <strong>{employee.full_name}</strong>
                      <span>{employee.department}</span>
                    </td>
                    <td>{employee.job_title}</td>
                    <td>{employee.country}</td>
                    <td>{formatMoney(employee.salary, employee.currency)}</td>
                    <td>
                      <span className={`status ${employee.employment_status.replace(" ", "").toLowerCase()}`}>
                        {employee.employment_status}
                      </span>
                    </td>
                    <td className="actions">
                      <button className="iconButton" onClick={() => startEditing(employee)} title="Edit">
                        <Edit3 size={16} />
                      </button>
                      <button className="iconButton danger" onClick={() => void handleDelete(employee)} title="Delete">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <button disabled={offset === 0 || busy} onClick={() => void refresh(Math.max(offset - pageSize, 0))}>
              Previous
            </button>
            <span>
              {total === 0 ? 0 : offset + 1}-{Math.min(offset + pageSize, total)} of {total}
            </span>
            <button disabled={offset + pageSize >= total || busy} onClick={() => void refresh(offset + pageSize)}>
              Next
            </button>
          </div>
        </section>

        <aside className="panel sidePanel">
          <div className="panelHeader">
            <div>
              <h2>{editing ? "Update Employee" : "Add Employee"}</h2>
              <p>{editing ? editing.full_name : selectedCountry}</p>
            </div>
            {editing ? (
              <button className="iconButton" onClick={() => setEditing(null)} title="Cancel edit">
                <X size={18} />
              </button>
            ) : null}
          </div>
          <EmployeeForm form={form} setForm={setForm} onSubmit={handleSubmit} busy={busy} editing={Boolean(editing)} />

          <div className="departmentList">
            <h3>Departments</h3>
            {insights?.department_breakdown.map((department) => (
              <div className="departmentRow" key={department.department}>
                <span>{department.department}</span>
                <strong>{formatMoney(department.avg_salary, currency)}</strong>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <article className="metric">
      {icon}
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function EmployeeForm({
  form,
  setForm,
  onSubmit,
  busy,
  editing,
}: {
  form: EmployeePayload;
  setForm: React.Dispatch<React.SetStateAction<EmployeePayload>>;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  busy: boolean;
  editing: boolean;
}) {
  function update<K extends keyof EmployeePayload>(key: K, value: EmployeePayload[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <form className="employeeForm" onSubmit={onSubmit}>
      <label>
        Full name
        <input value={form.full_name} onChange={(event) => update("full_name", event.target.value)} required />
      </label>
      <label>
        Job title
        <input value={form.job_title} onChange={(event) => update("job_title", event.target.value)} required />
      </label>
      <div className="twoCol">
        <label>
          Country
          <input value={form.country} onChange={(event) => update("country", event.target.value)} required />
        </label>
        <label>
          Department
          <input value={form.department} onChange={(event) => update("department", event.target.value)} required />
        </label>
      </div>
      <div className="twoCol">
        <label>
          Salary
          <input
            type="number"
            min="0"
            value={form.salary}
            onChange={(event) => update("salary", Number(event.target.value))}
            required
          />
        </label>
        <label>
          Currency
          <input value={form.currency} maxLength={3} onChange={(event) => update("currency", event.target.value.toUpperCase())} required />
        </label>
      </div>
      <div className="twoCol">
        <label>
          Status
          <select value={form.employment_status} onChange={(event) => update("employment_status", event.target.value as EmployeePayload["employment_status"])}>
            <option>Active</option>
            <option>On Leave</option>
            <option>Terminated</option>
          </select>
        </label>
        <label>
          Hired on
          <input type="date" value={form.hired_on} onChange={(event) => update("hired_on", event.target.value)} required />
        </label>
      </div>
      <button className="primary full" disabled={busy}>
        {editing ? "Save changes" : "Add employee"}
      </button>
    </form>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);


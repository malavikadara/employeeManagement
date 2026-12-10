import { useEffect, useState } from "react";
import api, { login } from "./api";
import Departments from "./Departments";
import Employees from "./Employees";
import Projects from "./Projects";
import Allocations from "./Allocations";
import Leaves from "./Leaves";

export default function App() {
  const [authenticated, setAuthenticated] = useState(Boolean(localStorage.getItem("access")));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [activeTab, setActiveTab] = useState("employees");

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [dashboard, setDashboard] = useState(null);

  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [empRes, deptRes, dashRes, projRes, allocRes, leaveRes] = await Promise.all([
        api.get("/employees/", { params: search ? { search } : {} }),
        api.get("/departments/"),
        api.get("/dashboard/"),
        api.get("/project/"),
        api.get("/allocation/"),
        api.get("/leave/"),
      ]);
      setEmployees(empRes.data.results ?? empRes.data);
      setDepartments(deptRes.data.results ?? deptRes.data);
      setDashboard(dashRes.data);
      setProjects(projRes.data.results ?? projRes.data);
      setAllocations(allocRes.data.results ?? allocRes.data);
      setLeaves(leaveRes.data.results ?? leaveRes.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load data. Check the backend and your login.");
    } finally {
      setLoading(false);
    }
  }

  async function refreshEmployees() {
    try {
      const [empRes, dashRes, deptRes] = await Promise.all([
        api.get("/employees/", { params: search ? { search } : {} }),
        api.get("/dashboard/"),
        api.get("/departments/"),
      ]);
      setEmployees(empRes.data.results ?? empRes.data);
      setDashboard(dashRes.data);
      setDepartments(deptRes.data.results ?? deptRes.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to refresh employee data.");
    }
  }

  useEffect(() => {
    if (authenticated) loadData();
  }, [authenticated, search]);

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    try {
      await login(username, password);
      setAuthenticated(true);
      setPassword("");
    } catch {
      setError("Login failed. Check your username and password.");
      setPassword("");
    }
  }

  function logout() {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    setAuthenticated(false);
    setEmployees([]);
    setProjects([]);
    setAllocations([]);
    setLeaves([]);
  }

  if (!authenticated) {
    return (
      <main className="login-wrap">
        <form className="login-card" onSubmit={handleLogin}>
          <div className="eyebrow">PEOPLE OPERATIONS</div>
          <h1>Employee Management</h1>
          <p>Sign in with your Django superuser account.</p>
          {error && <div className="error">{error}</div>}
          <label>Username<input value={username} onChange={e => setUsername(e.target.value)} required /></label>
          <label>Password<input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          /></label>
          <button className="primary full">Sign in</button>
        </form>
      </main>
    );
  }

  return (
    <main className="page">
      <header className="topbar">
        <div><h1>Employee Management</h1></div>
        <button className="secondary" onClick={logout}>Log out</button>
      </header>

      {error && <div className="error">{error}</div>}

      <section className="stats">
        <Stat label="Total employees" value={dashboard?.total_employees ?? "—"} />
        <Stat label="Active employees" value={dashboard?.active_employees ?? "—"} />
        <Stat label="Total projects" value={dashboard?.total_projects ?? "—"} />
        <Stat label="Active projects" value={dashboard?.active_projects ?? "—"} />
        <Stat label="Pending leaves" value={dashboard?.pending_leaves ?? "—"} />
        <Stat label="Total departments" value={dashboard?.total_departments ?? "—"} />
      </section>

      <nav style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem" }}>
        <button className={activeTab === "departments" ? "primary" : "secondary"} onClick={() => setActiveTab("departments")}>Departments</button>
        <button className={activeTab === "employees" ? "primary" : "secondary"} onClick={() => setActiveTab("employees")}>Employees</button>
        <button className={activeTab === "projects" ? "primary" : "secondary"} onClick={() => setActiveTab("projects")}>Projects</button>
        <button className={activeTab === "allocations" ? "primary" : "secondary"} onClick={() => setActiveTab("allocations")}>Allocations</button>
        <button className={activeTab === "leaves" ? "primary" : "secondary"} onClick={() => setActiveTab("leaves")}>Leaves</button>
      </nav>

      {activeTab === "departments" && (
        <Departments departments={departments} onRefresh={loadData} onError={setError} />
      )}

      {activeTab === "employees" && (
        <Employees
          employees={employees}
          departments={departments}
          search={search}
          setSearch={setSearch}
          loading={loading}
          onRefresh={refreshEmployees}
          onError={setError}
        />
      )}

      {activeTab === "projects" && (
        <Projects projects={projects} onRefresh={loadData} onError={setError} />
      )}

      {activeTab === "allocations" && (
        <Allocations
          allocations={allocations}
          employees={employees}
          projects={projects}
          onRefresh={loadData}
          onError={setError}
        />
      )}

      {activeTab === "leaves" && (
        <Leaves leaves={leaves} employees={employees} onRefresh={loadData} onError={setError} />
      )}

    </main>
  );
}

function Stat({ label, value }) {
  return <article className="stat"><span>{label}</span><strong>{value}</strong></article>;
}

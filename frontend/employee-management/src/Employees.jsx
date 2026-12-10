import { useState } from "react";
import api from "./api";

const emptyEmployee = {
  name: "", email: "", salary: "", department: "",
  status: "ACTIVE", joining_date: new Date().toISOString().slice(0, 10),
};

export default function Employees({ employees, departments, search, setSearch, loading, onRefresh, onError }) {
  const [form, setForm] = useState(emptyEmployee);
  const [editingId, setEditingId] = useState(null);

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    onError("");
    try {
      const payload = { ...form, salary: Number(form.salary), department: Number(form.department) };
      if (editingId) {
        await api.put(`/employees/${editingId}/`, payload);
      } else {
        await api.post("/employees/", payload);
      }
      setForm(emptyEmployee);
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      onError(JSON.stringify(err.response?.data || "Could not save employee"));
    }
  }

  function handleEdit(employee) {
    setEditingId(employee.id);
    setForm({
      name: employee.name,
      email: employee.email,
      salary: employee.salary,
      department: employee.department,
      status: employee.status,
      joining_date: employee.joining_date,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this employee?")) return;
    try {
      await api.delete(`/employees/${id}/`);
      await onRefresh();
    } catch (err) {
      onError(err.response?.data?.detail || "Delete failed");
    }
  }

  return (
    <>
      <section className="panel">
        <div className="section-heading">
          <div><div className="eyebrow">DIRECTORY</div><h2>{editingId ? "Update employee" : "Add employee"}</h2></div>
        </div>
        <form className="employee-form" onSubmit={handleSubmit}>
          <label>Full name<input name="name" value={form.name} onChange={updateField} required /></label>
          <label>Email<input type="email" name="email" value={form.email} onChange={updateField} required /></label>
          <label>Salary<input type="number" min="0.01" step="0.01" name="salary" value={form.salary} onChange={updateField} required /></label>
          <label>Department<select name="department" value={form.department} onChange={updateField} required>
            <option value="">Select department</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select></label>
          <label>Status<select name="status" value={form.status} onChange={updateField}>
            <option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="ON_LEAVE">On leave</option>
          </select></label>
          <label>Joining date<input type="date" name="joining_date" value={form.joining_date} onChange={updateField} required /></label>
          <div className="form-actions">
            <button className="primary">{editingId ? "Save changes" : "Create employee"}</button>
            {editingId && <button type="button" className="secondary" onClick={() => { setEditingId(null); setForm(emptyEmployee); }}>Cancel</button>}
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="section-heading directory-heading">
          <div><div className="eyebrow">TEAM</div><h2>Employees</h2></div>
          <input className="search" placeholder="Search name or email..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        {loading ? <p>Loading employees…</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Employee</th><th>Email</th><th>Department</th><th>Salary</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {employees.map(emp => (
                  <tr key={emp.id}>
                    <td><strong>{emp.name}</strong><small>#{emp.id}</small></td>
                    <td>{emp.email}</td><td>{emp.department_name}</td>
                    <td>{Number(emp.salary).toLocaleString()}</td>
                    <td><span className={`status ${emp.status.toLowerCase()}`}>{emp.status.replace("_", " ")}</span></td>
                    <td className="actions"><button className="link" onClick={() => handleEdit(emp)}>Edit</button><button className="link danger" onClick={() => handleDelete(emp.id)}>Delete</button></td>
                  </tr>
                ))}
                {!employees.length && <tr><td colSpan="6" className="empty">No employees found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
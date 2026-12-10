import { useState } from "react";
import api from "./api";

const emptyAllocation = {
  employee: "",
  project: "",
  role: "Developer",
  allocation_percentage: "100",
  is_active: true,
};

export default function Allocations({ allocations, employees, projects, onRefresh, onError }) {
  const [form, setForm] = useState(emptyAllocation);
  const [editingId, setEditingId] = useState(null);

  function updateField(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: name === "is_active" ? value === "true" : value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    onError("");
    try {
      const payload = {
        ...form,
        employee: Number(form.employee),
        project: Number(form.project),
        allocation_percentage: Number(form.allocation_percentage) || 100,
        start_date: new Date().toISOString().slice(0, 10),
      };

      if (editingId) {
        await api.put(`/allocation/${editingId}/`, payload);
      } else {
        await api.post("/allocation/", payload);
      }
      setForm(emptyAllocation);
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      onError(JSON.stringify(err.response?.data || "Could not save allocation"));
    }
  }

  function handleEdit(allocation) {
    setEditingId(allocation.id);
    setForm({
      employee: allocation.employee,
      project: allocation.project,
      role: allocation.role || "Developer",
      allocation_percentage: allocation.allocation_percentage || "100",
      is_active: allocation.is_active ?? true,
      start_date: allocation.start_date || new Date().toISOString().slice(0, 10),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this allocation?")) return;
    try {
      await api.delete(`/allocation/${id}/`);
      await onRefresh();
    } catch (err) {
      onError(err.response?.data?.detail || "Could not delete allocation");
    }
  }

  return (
    <>
      <section className="panel">
        <div className="section-heading">
          <div><div className="eyebrow">RESOURCING</div><h2>{editingId ? "Update allocation" : "Assign allocation"}</h2></div>
        </div>
        <form className="employee-form" onSubmit={handleSubmit}>
          <label>Employee<select name="employee" value={form.employee} onChange={updateField} required>
            <option value="">Select employee</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.name} (#{e.id})</option>)}
          </select></label>
          <label>Project<select name="project" value={form.project} onChange={updateField} required>
            <option value="">Select project</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select></label>
          <label>Role<input name="role" value={form.role} onChange={updateField} placeholder="e.g. Lead, Frontend" /></label>
          <label>Allocation %<input type="number" min="1" max="100" name="allocation_percentage" value={form.allocation_percentage} onChange={updateField} /></label>
          <label>Active<select name="is_active" value={String(form.is_active)} onChange={updateField}>
            <option value="true">Yes</option><option value="false">No</option>
          </select></label>
          <label>Start date<input type="date" name="start_date" value={form.start_date} onChange={updateField} required /></label>
          <div className="form-actions">
            <button className="primary">{editingId ? "Save changes" : "Create allocation"}</button>
            {editingId && <button type="button" className="secondary" onClick={() => { setEditingId(null); setForm(emptyAllocation); }}>Cancel</button>}
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="section-heading">
          <div><div className="eyebrow">ASSIGNMENTS</div><h2>Allocations</h2></div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Employee</th><th>Project</th><th>Role</th><th>Allocation %</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {allocations.map(a => (
                <tr key={a.id}>
                  <td>{employees.find(e => e.id === a.employee)?.name || a.employee}</td>
                  <td>{projects.find(p => p.id === a.project)?.name || a.project}</td>
                  <td>{a.role || "—"}</td>
                  <td>{a.allocation_percentage ? `${a.allocation_percentage}%` : "—"}</td>
                  <td><span className={`status ${a.is_active ? "active" : "inactive"}`}>{a.is_active ? "Active" : "Inactive"}</span></td>
                  <td className="actions">
                    <button className="link" onClick={() => handleEdit(a)}>Edit</button>
                    <button className="link danger" onClick={() => handleDelete(a.id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {!allocations.length && <tr><td colSpan="6" className="empty">No allocations assigned.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
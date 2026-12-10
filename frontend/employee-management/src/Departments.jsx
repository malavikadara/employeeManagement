import { useState } from "react";
import api from "./api";

const emptyDepartment = {
  name: "",
  description: "",
};

export default function Departments({ departments, onRefresh, onError }) {
  const [form, setForm] = useState(emptyDepartment);
  const [editingId, setEditingId] = useState(null);

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    onError("");
    try {
      if (editingId) {
        await api.put(`/departments/${editingId}/`, form);
      } else {
        await api.post("/departments/", form);
      }
      setForm(emptyDepartment);
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      onError(JSON.stringify(err.response?.data || "Could not save department"));
    }
  }

  function handleEdit(dept) {
    setEditingId(dept.id);
    setForm({
      name: dept.name || "",
      description: dept.description || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this department? Note: Departments with assigned employees cannot be deleted.")) return;
    try {
      await api.delete(`/departments/${id}/`);
      await onRefresh();
    } catch (err) {
      onError(err.response?.data?.detail || JSON.stringify(err.response?.data || "Could not delete department"));
    }
  }

  return (
    <>
      <section className="panel">
        <div className="section-heading">
          <div><div className="eyebrow">ORGANIZATION</div><h2>{editingId ? "Update department" : "Add department"}</h2></div>
        </div>
        <form className="employee-form" onSubmit={handleSubmit}>
          <label>Department name<input name="name" value={form.name} onChange={updateField} required /></label>
          <label>Description<input name="description" value={form.description} onChange={updateField} /></label>
          <div className="form-actions">
            <button className="primary">{editingId ? "Save changes" : "Create department"}</button>
            {editingId && <button type="button" className="secondary" onClick={() => { setEditingId(null); setForm(emptyDepartment); }}>Cancel</button>}
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="section-heading">
          <div><div className="eyebrow">OVERVIEW</div><h2>Departments</h2></div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Description</th><th>Actions</th></tr></thead>
            <tbody>
              {departments.map(dept => (
                <tr key={dept.id}>
                  <td><strong>{dept.name}</strong><small>#{dept.id}</small></td>
                  <td>{dept.description || "—"}</td>
                  <td className="actions">
                    <button className="link" onClick={() => handleEdit(dept)}>Edit</button>
                    <button className="link danger" onClick={() => handleDelete(dept.id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {!departments.length && <tr><td colSpan="3" className="empty">No departments found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
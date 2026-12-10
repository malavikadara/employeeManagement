import { useState } from "react";
import api from "./api";

const emptyProject = {
  name: "",
  description: "",
  status: "ACTIVE",
  start_date: new Date().toISOString().slice(0, 10),
  end_date: "",
};

export default function Projects({ projects, onRefresh, onError }) {
  const [form, setForm] = useState(emptyProject);
  const [editingId, setEditingId] = useState(null);

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    onError("");
    try {
      const payload = { ...form };
      if (!payload.end_date) delete payload.end_date;

      if (editingId) {
        await api.put(`/project/${editingId}/`, payload);
      } else {
        await api.post("/project/", payload);
      }
      setForm(emptyProject);
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      onError(JSON.stringify(err.response?.data || "Could not save project"));
    }
  }

  function handleEdit(project) {
    setEditingId(project.id);
    setForm({
      name: project.name || "",
      description: project.description || "",
      status: project.status || "ACTIVE",
      start_date: project.start_date || new Date().toISOString().slice(0, 10),
      end_date: project.end_date || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this project?")) return;
    try {
      await api.delete(`/project/${id}/`);
      await onRefresh();
    } catch (err) {
      onError(err.response?.data?.detail || "Could not delete project");
    }
  }

  return (
    <>
      <section className="panel">
        <div className="section-heading">
          <div><div className="eyebrow">PROJECTS</div><h2>{editingId ? "Update project" : "Add project"}</h2></div>
        </div>
        <form className="employee-form" onSubmit={handleSubmit}>
          <label>Project name<input name="name" value={form.name} onChange={updateField} required /></label>
          <label>Description<input name="description" value={form.description} onChange={updateField} /></label>
          <label>Status<select name="status" value={form.status} onChange={updateField}>
            <option value="ACTIVE">Active</option><option value="COMPLETED">Completed</option><option value="ON_HOLD">On hold</option>
          </select></label>
          <label>Start date<input type="date" name="start_date" value={form.start_date} onChange={updateField} required /></label>
          <label>End date<input type="date" name="end_date" value={form.end_date} onChange={updateField} /></label>
          <div className="form-actions">
            <button className="primary">{editingId ? "Save changes" : "Create project"}</button>
            {editingId && <button type="button" className="secondary" onClick={() => { setEditingId(null); setForm(emptyProject); }}>Cancel</button>}
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="section-heading">
          <div><div className="eyebrow">OVERVIEW</div><h2>Projects</h2></div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Project</th><th>Description</th><th>Start Date</th><th>End Date</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {projects.map(proj => (
                <tr key={proj.id}>
                  <td><strong>{proj.name}</strong><small>#{proj.id}</small></td>
                  <td>{proj.description || "—"}</td>
                  <td>{proj.start_date}</td><td>{proj.end_date || "—"}</td>
                  <td><span className={`status ${proj.status?.toLowerCase()}`}>{proj.status}</span></td>
                  <td className="actions">
                    <button className="link" onClick={() => handleEdit(proj)}>Edit</button>
                    <button className="link danger" onClick={() => handleDelete(proj.id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {!projects.length && <tr><td colSpan="6" className="empty">No projects found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
import { useState } from "react";
import api from "./api";

const emptyLeave = {
  employee: "",
  leave_type: "ANNUAL",
  start_date: new Date().toISOString().slice(0, 10),
  end_date: new Date().toISOString().slice(0, 10),
  reason: "",
};

export default function Leaves({ leaves, employees, onRefresh, onError }) {
  const [form, setForm] = useState(emptyLeave);

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    onError("");
    try {
      await api.post("/leave/", { ...form, employee: Number(form.employee) });
      setForm(emptyLeave);
      await onRefresh();
    } catch (err) {
      onError(JSON.stringify(err.response?.data || "Could not submit leave"));
    }
  }

  async function handleStatusChange(id, action) {
    try {
      await api.post(`/leave/${id}/${action}/`);
      await onRefresh();
    } catch (err) {
      onError(err.response?.data?.detail || `Could not ${action} leave.`);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this leave record?")) return;
    try {
      await api.delete(`/leave/${id}/`);
      await onRefresh();
    } catch (err) {
      onError(err.response?.data?.detail || "Could not delete leave");
    }
  }

  return (
    <>
      <section className="panel">
        <div className="section-heading">
          <div><div className="eyebrow">LEAVE MANAGEMENT</div><h2>Request leave</h2></div>
        </div>
        <form className="employee-form" onSubmit={handleSubmit}>
          <label>Employee<select name="employee" value={form.employee} onChange={updateField} required>
            <option value="">Select employee</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select></label>
          <label>Leave type<select name="leave_type" value={form.leave_type} onChange={updateField}>
            <option value="ANNUAL">Annual</option><option value="SICK">Sick</option><option value="CASUAL">Casual</option>
          </select></label>
          <label>Start date<input type="date" name="start_date" value={form.start_date} onChange={updateField} required /></label>
          <label>End date<input type="date" name="end_date" value={form.end_date} onChange={updateField} required /></label>
          <label>Reason<input name="reason" value={form.reason} onChange={updateField} placeholder="Reason for leave" /></label>
          <div className="form-actions">
            <button className="primary">Submit leave</button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="section-heading">
          <div><div className="eyebrow">REQUESTS</div><h2>Leave history</h2></div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Employee</th><th>Type</th><th>Duration</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {leaves.map(l => (
                <tr key={l.id}>
                  <td>{employees.find(e => e.id === l.employee)?.name || l.employee}</td>
                  <td>{l.leave_type}</td>
                  <td>{l.start_date} to {l.end_date}</td>
                  <td>{l.reason || "—"}</td>
                  <td><span className={`status ${l.status?.toLowerCase()}`}>{l.status}</span></td>
                  <td className="actions">
                    {l.status === "PENDING" && (
                      <>
                        <button className="link" onClick={() => handleStatusChange(l.id, "approve")}>Approve</button>
                        <button className="link danger" onClick={() => handleStatusChange(l.id, "reject")}>Reject</button>
                      </>
                    )}
                    <button className="link danger" onClick={() => handleDelete(l.id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {!leaves.length && <tr><td colSpan="6" className="empty">No leave records found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
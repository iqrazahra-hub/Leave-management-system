import { useCallback, useEffect, useState } from "react";
import Modal from "../components/Modal.jsx";
import { Field, PageHead } from "../components/ui.jsx";
import { useToast } from "../components/Toast.jsx";
import { createDepartment, deleteDepartment, listDepartments, updateDepartment } from "../data/users.js";

// Admin only. Departments feed the "Department" dropdown when adding people.
// A department that still has employees cannot be deleted (the backend refuses).
export default function Departments() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | a department
  const [removing, setRemoving] = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setLoadError("");
    try { setRows(await listDepartments()); } catch (err) { setLoadError(err.message); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function remove() {
    try { await deleteDepartment(removing.id); toast(`${removing.name} was deleted.`); setRemoving(null); load(); }
    catch (err) { toast(err.message, "error"); setRemoving(null); }
  }

  return (
    <>
      <PageHead eyebrow="People operations" title="Departments" sub="Group your people. Employees are assigned to a department in the People directory."
        action={<button className="btn btn-sm" onClick={() => setEditing("new")}>+ Add department</button>} />
      {loadError && <p className="note note--amber" role="alert">{loadError} <button className="btn btn--link" onClick={load}>Try again</button></p>}
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Department</th><th>Description</th><th>Employees</th><th /></tr></thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id}>
                  <td><b>{d.name}</b></td>
                  <td className="muted">{d.description || "—"}</td>
                  <td>{d.employeeCount}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <button className="btn btn--soft btn-sm" onClick={() => setEditing(d)}>Edit</button>{" "}
                    <button className="btn btn--ghost btn-sm" onClick={() => setRemoving(d)}>Delete</button>
                  </td>
                </tr>
              ))}
              {loading && <tr><td colSpan={4} className="muted">Loading departments…</td></tr>}
              {!loading && !rows.length && <tr><td colSpan={4} className="muted">No departments yet. Add your first one.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {editing && (
        <Modal title={editing === "new" ? "Add a department" : `Edit ${editing.name}`} onClose={() => setEditing(null)}>
          <DeptForm initial={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={(m) => { setEditing(null); toast(m); load(); }} />
        </Modal>
      )}
      {removing && (
        <Modal title="Delete department?" onClose={() => setRemoving(null)}>
          <div className="form">
            <p>Delete <b>{removing.name}</b>? {removing.employeeCount > 0 ? `It still has ${removing.employeeCount} employee(s), so the system will not allow it. Move them first.` : "This can’t be undone."}</p>
            <div className="actions"><button className="btn btn--ghost btn-sm" onClick={() => setRemoving(null)}>Cancel</button><button className="btn btn-sm" onClick={remove}>Delete</button></div>
          </div>
        </Modal>
      )}
    </>
  );
}

function DeptForm({ initial, onSaved, onClose }) {
  const [f, setF] = useState({ name: initial?.name || "", description: initial?.description || "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!f.name.trim()) return setErrors({ name: "Enter a department name." });
    setBusy(true);
    try {
      if (initial) await updateDepartment(initial.id, f); else await createDepartment(f);
      onSaved(initial ? "Department updated." : "Department added.");
    } catch (err) { setErrors({ name: err.fields.name || err.message }); } finally { setBusy(false); }
  }
  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label="Name" error={errors.name}><input className="ctl" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus /></Field>
      <Field label="Description (optional)"><input className="ctl" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <div className="actions"><button type="button" className="btn btn--ghost btn-sm" onClick={onClose}>Cancel</button><button className="btn btn-sm" disabled={busy}>{busy ? "Saving…" : "Save"}</button></div>
    </form>
  );
}

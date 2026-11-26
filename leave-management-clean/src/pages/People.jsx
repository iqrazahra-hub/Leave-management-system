import { useCallback, useEffect, useState } from "react";
import Avatar from "../components/Avatar.jsx";
import Modal from "../components/Modal.jsx";
import { Field, PageHead } from "../components/ui.jsx";
import { useToast } from "../components/Toast.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import {
  ROLE_LABEL, STATUS_LABEL, createEmployee, eligibleManagers, generatePassword, listDepartments, listEmployees,
  needsManager, passwordProblem, resetEmployeePassword, setEmployeeStatus, updateEmployee,
} from "../data/users.js";

const PAGE = 10;

// Admin only: add people, assign role, department and reporting manager, deactivate accounts, reset passwords.
// Everything is saved on the backend. (Managers and employees never see this screen.)
export default function People() {
  const { user: me, refresh } = useAuth();
  const toast = useToast();
  const [people, setPeople] = useState([]);
  const [depts, setDepts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);   // null | "new" | a person
  const [resetting, setResetting] = useState(null); // a person
  const [creds, setCreds] = useState(null);       // { person, password, title } shown once

  const load = useCallback(async () => {
    setLoading(true); setLoadError("");
    try { const [p, d] = await Promise.all([listEmployees(), listDepartments()]); setPeople(p); setDepts(d); }
    catch (err) { setLoadError(err.message); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const rows = people.filter((u) =>
    (role === "all" || u.role === role) && (status === "all" || u.status === status) &&
    `${u.name} ${u.email} ${u.department} ${u.employeeId}`.toLowerCase().includes(q.toLowerCase()));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice((page - 1) * PAGE, page * PAGE);
  const count = (r) => people.filter((u) => u.role === r && u.status === "active").length;
  const filter = (set) => (e) => { set(e.target.value); setPage(1); };

  function saved(message, credentials) {
    setEditing(null); setResetting(null); toast(message); load(); refresh().catch(() => {}); // refresh: Admin may have edited their own details
    if (credentials) setCreds(credentials);
  }

  return (
    <>
      <PageHead eyebrow="People operations" title="People directory" sub="Add employees, assign roles and reporting managers, and control who can sign in."
        action={<button className="btn btn-sm" onClick={() => setEditing("new")}>+ Add user</button>} />
      {loadError && <p className="note note--amber" role="alert">{loadError} <button className="btn btn--link" onClick={load}>Try again</button></p>}
      <div className="stats">
        {[["Active people", people.filter((u) => u.status === "active").length], ["Employees", count("employee")], ["Managers", count("manager")], ["Admins", count("admin")]].map(([l, n], i) => (
          <div key={l} className={`card${i === 0 ? " card--dark" : ""}`}><p className="stat__label">{l}</p><p className="stat__num">{String(n).padStart(2, "0")}</p></div>
        ))}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <div className="toolbar">
          <input className="ctl" placeholder="Search by name, email, ID or department" value={q} onChange={filter(setQ)} aria-label="Search people" />
          <select className="ctl" value={role} onChange={filter(setRole)} aria-label="Filter by role">
            <option value="all">All roles</option>
            {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className="ctl" value={status} onChange={filter(setStatusFilter)} aria-label="Filter by status">
            <option value="all">All statuses</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Person</th><th>Role</th><th>Department</th><th>Reports to</th><th>Status</th><th /></tr></thead>
            <tbody>
              {shown.map((u) => (
                <tr key={u.id}>
                  <td><div className="person"><Avatar name={u.name} /><div><b>{u.name}</b>{u.id === me.id && " (you)"}<small>{u.email}</small></div></div></td>
                  <td><span className={`badge badge--${u.role}`}>{ROLE_LABEL[u.role]}</span></td>
                  <td>{u.department}<small className="muted" style={{ display: "block" }}>{u.designation}</small></td>
                  <td>{u.managerName}</td>
                  <td><span className={`badge badge--${u.status}`}>{STATUS_LABEL[u.status]}</span>{u.mustChangePassword && <small className="muted" style={{ display: "block" }}>Temp password</small>}</td>
                  <td style={{ whiteSpace: "nowrap" }}><button className="btn btn--soft btn-sm" onClick={() => setEditing(u)}>Edit</button></td>
                </tr>
              ))}
              {loading && <tr><td colSpan={6} className="muted">Loading people…</td></tr>}
              {!loading && !shown.length && <tr><td colSpan={6} className="muted">No people match your search.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="between">
          <p className="muted">Showing {shown.length} of {rows.length} people. Deactivated people stay here so their leave history is kept.</p>
          <div className="cal__nav">
            <button className="btn btn--ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page">‹</button>
            <span className="muted">Page {page} of {pages}</span>
            <button className="btn btn--ghost btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page">›</button>
          </div>
        </div>
      </div>

      {editing && (
        <Modal title={editing === "new" ? "Add a new user" : `Edit ${editing.name}`} onClose={() => setEditing(null)}>
          <UserForm initial={editing === "new" ? null : editing} people={people} depts={depts} isSelf={editing !== "new" && editing.id === me.id}
            onSaved={saved} onClose={() => setEditing(null)} onReset={(p) => { setEditing(null); setResetting(p); }} />
        </Modal>
      )}
      {resetting && <ResetModal person={resetting} onClose={() => setResetting(null)} onDone={saved} />}
      {creds && <CredentialsModal {...creds} onClose={() => setCreds(null)} />}
    </>
  );
}

// Shown once after creating an account or resetting a password: Admin passes these to the employee,
// who will be forced to choose their own password at first login.
function CredentialsModal({ person, password, title, onClose }) {
  const toast = useToast();
  const text = `Email: ${person.email}\nTemporary password: ${password}`;
  const copy = async () => { try { await navigator.clipboard.writeText(text); toast("Copied."); } catch { toast("Copy failed. Select the text and copy it.", "error"); } };
  return (
    <Modal title={title} onClose={onClose}>
      <div className="form">
        <p>Give these login details to <b>{person.name}</b>. They will be asked to choose their own password the first time they log in.</p>
        <Field label="Email"><input className="ctl invite__link" readOnly value={person.email} onFocus={(e) => e.target.select()} /></Field>
        <Field label="Temporary password"><input className="ctl invite__link" readOnly value={password} onFocus={(e) => e.target.select()} /></Field>
        <p className="hint">This password is shown only now. It is not stored here and can’t be looked up later, but you can always reset it.</p>
        <div className="actions"><button type="button" className="btn btn-sm" onClick={copy}>Copy details</button><button type="button" className="btn btn--ghost btn-sm" onClick={onClose}>Done</button></div>
      </div>
    </Modal>
  );
}

function ResetModal({ person, onClose, onDone }) {
  const [pw, setPw] = useState(generatePassword());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const problem = passwordProblem(pw);
    if (problem) return setError(problem);
    setBusy(true);
    try { await resetEmployeePassword(person.id, pw); onDone(`Temporary password set for ${person.name}.`, { person, password: pw, title: "Password reset" }); }
    catch (err) { setError(err.fields.temporaryPassword || err.message); } finally { setBusy(false); }
  }
  return (
    <Modal title={`Reset password for ${person.name}`} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <p>This sets a new temporary password. {person.name.split(" ")[0]} must change it at the next login.</p>
        <Field label="Temporary password" error={error}>
          <div className="pwrow"><input className="ctl invite__link" value={pw} onChange={(e) => setPw(e.target.value)} />
            <button type="button" className="btn btn--ghost btn-sm" onClick={() => setPw(generatePassword())}>Generate</button></div>
        </Field>
        <div className="actions"><button type="button" className="btn btn--ghost btn-sm" onClick={onClose}>Cancel</button><button className="btn btn-sm" disabled={busy}>{busy ? "Saving…" : "Set password"}</button></div>
      </form>
    </Modal>
  );
}

function UserForm({ initial, people, depts, isSelf, onSaved, onClose, onReset }) {
  const isNew = !initial;
  const [f, setF] = useState(
    initial
      ? { name: initial.name, email: initial.email, role: initial.role, departmentId: initial.departmentId, designation: initial.designation, phone: initial.phone, joinDate: initial.joined, managerId: initial.managerId || "", status: initial.status }
      : { name: "", email: "", role: "employee", departmentId: "", designation: "", phone: "", joinDate: "", managerId: "", temporaryPassword: generatePassword() }
  );
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setRole = (e) => setF({ ...f, role: e.target.value, managerId: e.target.value === "admin" ? "" : f.managerId }); // admins have no manager
  const managers = eligibleManagers(people, initial?.id);
  const hasManager = needsManager(f.role);

  async function submit(e) {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = "Enter the full name.";
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = "Enter a valid email address.";
    if (f.role === "employee" && !f.managerId) er.managerId = "Choose a reporting manager.";
    if (isNew) { const p = passwordProblem(f.temporaryPassword); if (p) er.temporaryPassword = p; }
    // A manager who still leads people must not be deactivated or demoted until the team is moved.
    if (!isNew && initial.role === "manager" && (f.status === "deactivated" || f.role !== "manager") && people.some((p) => p.managerId === initial.id && p.status === "active"))
      er.status = "This manager still has team members. Move them to another manager first.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      if (isNew) {
        const person = await createEmployee(f);
        onSaved(`Account created for ${person.name}.`, { person, password: f.temporaryPassword, title: "Account created" });
      } else {
        await updateEmployee(initial.id, f, initial);
        if (f.status !== initial.status) await setEmployeeStatus(initial.id, f.status);
        onSaved(`${f.name.trim()} was updated.`);
      }
    } catch (err) {
      const map = { name: "name", email: "email", temporaryPassword: "temporaryPassword", reportingManagerId: "managerId", departmentId: "departmentId", phone: "phone", designation: "designation", joinDate: "joinDate" };
      const next = {};
      for (const [field, msg] of Object.entries(err.fields || {})) next[map[field] || "form"] = msg;
      if (!Object.keys(next).length) next[err.status === 409 ? "email" : err.status === 400 && !isNew && f.status !== initial.status ? "status" : "form"] = err.message;
      setErrors(next);
    } finally { setBusy(false); }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label="Full name" error={errors.name}><input className="ctl" value={f.name} onChange={set("name")} autoFocus /></Field>
      <Field label="Work email" error={errors.email}><input className="ctl" type="email" value={f.email} onChange={set("email")} placeholder="name@company.com" /></Field>
      <div className="row2">
        <Field label="Role"><select className="ctl" value={f.role} onChange={setRole} disabled={isSelf}>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Department" error={errors.departmentId}>
          <select className="ctl" value={f.departmentId} onChange={set("departmentId")}>
            <option value="">No department</option>
            {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </Field>
      </div>
      <div className="row2">
        <Field label="Designation" error={errors.designation}><input className="ctl" value={f.designation} onChange={set("designation")} placeholder="e.g. Frontend engineer" /></Field>
        <Field label="Phone (optional)" error={errors.phone}><input className="ctl" value={f.phone} onChange={set("phone")} placeholder="+92-300-1234567" /></Field>
      </div>
      <div className="row2">
        <Field label="Join date (optional)" error={errors.joinDate}><input className="ctl" type="date" value={f.joinDate} onChange={set("joinDate")} /></Field>
        {hasManager ? (
          <Field label={`Reporting manager${f.role === "manager" ? " (optional)" : ""}`} error={errors.managerId}>
            <select className="ctl" value={f.managerId} onChange={set("managerId")}>
              <option value="">{f.role === "manager" ? "None" : "Select…"}</option>
              {managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Field>
        ) : <p className="hint">Admins do not report to anyone.</p>}
      </div>
      {!isNew && f.email.trim().toLowerCase() !== initial.email && <p className="hint">The person will log in with the new email from now on.</p>}
      {isSelf && <p className="hint">You can’t change your own role or deactivate your own account.</p>}
      {isNew ? (
        <Field label="Temporary password" error={errors.temporaryPassword}>
          <div className="pwrow"><input className="ctl invite__link" value={f.temporaryPassword} onChange={set("temporaryPassword")} />
            <button type="button" className="btn btn--ghost btn-sm" onClick={() => setF({ ...f, temporaryPassword: generatePassword() })}>Generate</button></div>
        </Field>
      ) : (
        <Field label="Account status" error={errors.status}>
          <div className="pwrow">
            <select className="ctl" value={f.status} onChange={set("status")} disabled={isSelf}>
              <option value="active">Active – can sign in</option>
              <option value="deactivated">Deactivated – left the company</option>
            </select>
            <button type="button" className="btn btn--ghost btn-sm" onClick={() => onReset(initial)}>Reset password</button>
          </div>
        </Field>
      )}
      {isNew && <p className="hint">The employee must change this temporary password the first time they log in. You will see it again right after saving so you can pass it on.</p>}
      {errors.form && <p className="field__error" role="alert">{errors.form}</p>}
      <div className="actions">
        <button type="button" className="btn btn--ghost btn-sm" onClick={onClose}>Cancel</button>
        <button className="btn btn-sm" disabled={busy}>{busy ? "Saving…" : isNew ? "Create account" : "Save changes"}</button>
      </div>
    </form>
  );
}

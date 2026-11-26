import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Field, PageHead } from "../components/ui.jsx";
import { useToast } from "../components/Toast.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import { LEAVE_TYPES } from "../data/settings.js";
import { nextWorkingDay, skippedHolidays, todayIso, workingDays } from "../data/holidays.js";

export default function ApplyLeave() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const { settings: s } = useSettings();
  const firstDay = nextWorkingDay(todayIso(s.timezone), s);
  const [f, setF] = useState({ type: "annual", start: firstDay, end: firstDay, reason: "" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const days = workingDays(f.start, f.end, s);
  const typeLabel = LEAVE_TYPES.find(([k]) => k === f.type)[1];
  const balance = s.allowances[f.type];
  const skipped = skippedHolidays(f.start, f.end, s);
  // Rules: sick leave has a maximum per request, and nobody can go past their balance.
  const rule = f.type === "sick" && days > s.sickMaxDays ? `Sick leave cannot be more than ${s.sickMaxDays} working days in one request.`
    : days > balance ? `This is more than your ${typeLabel.toLowerCase()} balance of ${balance} days.` : "";

  function submit(e) {
    e.preventDefault();
    if (f.end < f.start) return setError("Choose an end date on or after the start date.");
    if (!days) return setError("Those dates are weekends or public holidays, so no leave is needed.");
    if (rule) return setError(rule);
    if (!f.reason.trim()) return setError("Add a short reason for your leave.");
    // TODO: POST the request to your API here.
    toast("Leave request submitted. Your manager has been notified.");
    navigate("/employee/requests");
  }

  return (
    <>
      <Link to="/employee" className="back">← Back to overview</Link>
      <PageHead title="Make time for yourself" sub="Plan your break. We’ll handle the paperwork." />
      <div className="split">
        <form className="card form" onSubmit={submit}>
          <h3>Leave details</h3>
          <p className="muted">All fields are required unless marked optional.</p>
          <Field label="Leave type">
            <select className="ctl" value={f.type} onChange={set("type")}>
              {LEAVE_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          <div className="row2">
            <Field label="Start date"><input className="ctl" type="date" value={f.start} onChange={set("start")} /></Field>
            <Field label="End date"><input className="ctl" type="date" value={f.end} onChange={set("end")} /></Field>
          </div>
          <p className={`note ${rule ? "note--amber" : "note--green"}`}>
            {rule || `${days} working ${days === 1 ? "day" : "days"} requested · Weekends and public holidays are excluded`}
            {!rule && skipped.length > 0 && ` (skipped: ${skipped.map((h) => h.name).join(", ")})`}
          </p>
          <Field label="Reason for leave">
            <textarea className="ctl" rows={3} placeholder="A short break to recharge and spend time with family." value={f.reason} onChange={set("reason")} />
          </Field>
          <Field label="Attachment (optional)">
            <span className="drop">
              {file ? file.name : "↑ Click to upload"}<small>PDF, PNG or JPG · Up to 10 MB</small>
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" hidden onChange={(e) => {
                const picked = e.target.files[0];
                if (picked && picked.size > 10 * 1024 * 1024) { setError("The file is larger than 10 MB."); return; }
                setError(""); setFile(picked || null);
              }} />
            </span>
          </Field>
          {error && <p className="field__error" role="alert">{error}</p>}
          <div className="actions">
            <Link to="/employee" className="btn btn--ghost btn-sm">Cancel</Link>
            <button className="btn btn-sm" type="submit" disabled={!!rule}>Submit request →</button>
          </div>
        </form>

        <div className="stack">
          <div className="card card--green">
            <h3>A little peace of mind</h3>
            <p className="muted">Your {typeLabel.toLowerCase()} balance</p>
            <p className="big">{balance} days</p>
            <p className="kv"><span>This request</span><b>− {days} days</b></p>
            <p className="kv"><span>Balance after approval</span><b className="c-green">{balance - days} days</b></p>
            <p className="muted">Approver</p><b>{user.managerName}</b>
          </div>
          <div className="card">
            <h3>Before you submit</h3>
            <p className="muted">Please request annual leave at least 3 working days in advance.{f.type === "sick" && ` Sick leave is limited to ${s.sickMaxDays} working days per request.`} Your manager will be notified when you submit.</p>
            <a className="link" href="#policy">Read leave policy ↗</a>
          </div>
        </div>
      </div>
    </>
  );
}

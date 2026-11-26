import { useEffect, useState } from "react";
import Avatar from "../components/Avatar.jsx";
import { PageHead } from "../components/ui.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { STATUS_LABEL, listEmployees } from "../data/users.js";

// Manager, view-only: the people who report to the signed-in manager.
// NOTE: the backend's employee list is Admin-only, so a manager gets "403". Until the backend adds a
// "my team" endpoint for managers, we show a clear message instead of an empty or broken page.
export default function Team() {
  const { user } = useAuth();
  const [team, setTeam] = useState([]);
  const [state, setState] = useState("loading"); // loading | ok | blocked | error
  const [error, setError] = useState("");
  useEffect(() => {
    listEmployees({ reportingManagerId: user.id })
      .then((list) => { setTeam(list.filter((u) => u.status === "active")); setState("ok"); })
      .catch((err) => { if (err.status === 403) setState("blocked"); else { setError(err.message); setState("error"); } });
  }, [user.id]);
  return (
    <>
      <PageHead eyebrow="My team" title="People who report to you" sub="This list is managed by Admin. You can view it but not change it." />
      <div className="card">
        {state === "blocked" && <p className="note note--amber">The server does not yet let managers see their team list. This needs a small backend addition (an endpoint for a manager’s own team). Admins can see everyone in the People directory.</p>}
        {state === "error" && <p className="note note--amber" role="alert">{error}</p>}
        <div className="table-wrap">
          <table>
            <thead><tr><th>Person</th><th>Employee ID</th><th>Department</th><th>Status</th></tr></thead>
            <tbody>
              {team.map((u) => (
                <tr key={u.id}>
                  <td><div className="person"><Avatar name={u.name} /><div><b>{u.name}</b><small>{u.email}</small></div></div></td>
                  <td>{u.employeeId}</td>
                  <td>{u.department}<small className="muted" style={{ display: "block" }}>{u.designation}</small></td>
                  <td><span className={`badge badge--${u.status}`}>{STATUS_LABEL[u.status]}</span></td>
                </tr>
              ))}
              {state === "loading" && <tr><td colSpan={4} className="muted">Loading…</td></tr>}
              {state === "ok" && !team.length && <tr><td colSpan={4} className="muted">No one reports to you yet. Ask Admin to assign team members.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

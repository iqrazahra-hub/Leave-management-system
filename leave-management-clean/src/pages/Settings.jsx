import { useEffect, useState } from "react";
import { Field, PageHead } from "../components/ui.jsx";
import { useToast } from "../components/Toast.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import { DEFAULTS, FONTS, LEAVE_TYPES, NOTIFY_EVENTS, PRESETS, SIDEBARS, TEXT_SIZES, TIMEZONES } from "../data/settings.js";
import { hiddenOfYear, holidaysOfYear, fmt, nowText, todayIso } from "../data/holidays.js";
import { isHex } from "../theme/palette.js";

const TABS = [["appearance", "Appearance"], ["branding", "Branding"], ["general", "General"], ["leave", "Leave rules"], ["holidays", "Holidays"], ["notify", "Notifications"]];
const DAYS = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]];

// Admin only. Every change is previewed live; nothing is kept until "Save changes".
export default function Settings() {
  const { saved, save, preview } = useSettings();
  const toast = useToast();
  const [tab, setTab] = useState("appearance");
  const [d, setD] = useState(saved);
  const dirty = JSON.stringify(d) !== JSON.stringify(saved);
  const set = (patch) => setD((x) => ({ ...x, ...patch }));

  useEffect(() => { preview(dirty ? d : null); }, [d, dirty, preview]);
  useEffect(() => () => preview(null), [preview]); // leaving the page restores the saved look

  function onSave() {
    if (!d.appName.trim() || !d.companyName.trim()) return toast("App name and company name cannot be empty.", "error");
    save({ ...d, appName: d.appName.trim(), companyName: d.companyName.trim() });
    toast("Settings saved.");
  }

  return (
    <>
      <PageHead eyebrow="Admin" title="Settings" sub="Control how the system looks and how leave rules work for everyone."
        action={<div className="actions">
          <button className="btn btn--ghost btn-sm" onClick={() => setD({ ...DEFAULTS })}>Reset to defaults</button>
          <button className="btn btn-sm" onClick={onSave} disabled={!dirty}>{dirty ? "Save changes" : "Saved"}</button>
        </div>} />
      <div className="set">
        <nav className="set__tabs" aria-label="Settings sections">
          {TABS.map(([k, l]) => <button key={k} className={tab === k ? "is-on" : ""} onClick={() => setTab(k)}>{l}</button>)}
        </nav>
        <div>
          {tab === "appearance" && <Appearance d={d} set={set} />}
          {tab === "branding" && <Branding d={d} set={set} toast={toast} />}
          {tab === "general" && <General d={d} set={set} />}
          {tab === "leave" && <LeaveRules d={d} set={set} />}
          {tab === "holidays" && <Holidays d={d} set={set} />}
          {tab === "notify" && <Notify d={d} set={set} />}
        </div>
      </div>
    </>
  );
}

function ColorField({ label, value, onChange }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <Field label={label}>
      <div className="colorrow">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} picker`} />
        <input className="ctl" value={text} maxLength={7} onChange={(e) => { setText(e.target.value); if (isHex(e.target.value)) onChange(e.target.value.toLowerCase()); }} />
      </div>
    </Field>
  );
}

function Appearance({ d, set }) {
  return (
    <>
      <div className="card form">
        <div><h3>Color theme</h3><p className="muted">Pick a ready-made theme, or choose your own colors below.</p></div>
        <div className="presets">
          {Object.entries(PRESETS).map(([k, p]) => (
            <button key={k} type="button" className={`preset${d.theme === k ? " is-on" : ""}`} onClick={() => set({ theme: k, primary: p.primary, secondary: p.secondary, accent: p.accent })}>
              <span className="sw"><i style={{ background: p.primary }} /><i style={{ background: p.secondary }} /><i style={{ background: p.accent }} /></span>
              <b>{p.label}</b>
            </button>
          ))}
        </div>
        <div className="row2">
          <ColorField label="Primary color (main / dark)" value={d.primary} onChange={(v) => set({ primary: v, theme: "custom" })} />
          <ColorField label="Secondary color (light)" value={d.secondary} onChange={(v) => set({ secondary: v, theme: "custom" })} />
        </div>
        <ColorField label="Accent color (holidays, highlights)" value={d.accent} onChange={(v) => set({ accent: v, theme: "custom" })} />
        {d.theme === "custom" && <p className="hint">Using custom colors.</p>}
      </div>
      <div className="card form">
        <h3>Text and layout</h3>
        <div className="row2">
          <Field label="Font"><select className="ctl" value={d.fontFamily} onChange={(e) => set({ fontFamily: e.target.value })}>{Object.entries(FONTS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}</select></Field>
          <Field label="Sidebar style"><select className="ctl" value={d.sidebar} onChange={(e) => set({ sidebar: e.target.value })}>{Object.entries(SIDEBARS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        </div>
        <Field label="Text size">
          <span className="seg">{Object.entries(TEXT_SIZES).map(([k, [l]]) => <button key={k} type="button" className={d.textSize === k ? "is-on" : ""} onClick={() => set({ textSize: k })}>{l}</button>)}</span>
        </Field>
        <p className="hint">These apply to everyone. Each person can still switch between light and dark mode for themselves with the sun/moon button.</p>
      </div>
    </>
  );
}

function Branding({ d, set, toast }) {
  function pick(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|svg\+xml|webp)$/.test(file.type)) return toast("Use a PNG, JPG, SVG or WebP image.", "error");
    if (file.size > 300 * 1024) return toast("The logo is larger than 300 KB.", "error");
    const r = new FileReader();
    r.onload = () => set({ logo: String(r.result) });
    r.readAsDataURL(file);
  }
  return (
    <div className="card form">
      <h3>Branding</h3>
      <div className="row2">
        <Field label="Application name"><input className="ctl" value={d.appName} onChange={(e) => set({ appName: e.target.value })} maxLength={40} /></Field>
        <Field label="Company name"><input className="ctl" value={d.companyName} onChange={(e) => set({ companyName: e.target.value })} maxLength={40} /></Field>
      </div>
      <Field label="Logo">
        <div className="logo-box">
          <span className="prev">{d.logo ? <img src={d.logo} alt="Logo preview" /> : <span className="muted">None</span>}</span>
          <label className="btn btn--ghost btn-sm" style={{ cursor: "pointer" }}>Upload logo<input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden onChange={pick} /></label>
          {d.logo && <button type="button" className="btn btn--ghost btn-sm" onClick={() => set({ logo: "" })}>Remove</button>}
        </div>
      </Field>
      <p className="hint">PNG, JPG, SVG or WebP, up to 300 KB. A square logo looks best.</p>
    </div>
  );
}

function General({ d, set }) {
  const toggle = (n) => set({ weekend: d.weekend.includes(n) ? d.weekend.filter((x) => x !== n) : [...d.weekend, n] });
  return (
    <div className="card form">
      <h3>General</h3>
      <Field label="Company time zone">
        <select className="ctl" value={d.timezone} onChange={(e) => set({ timezone: e.target.value })}>{TIMEZONES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </Field>
      <p className="note note--green">Now in this time zone: {nowText(d.timezone)} · Today is {fmt(todayIso(d.timezone))}. The calendar, “today” and holidays follow this zone.{d.timezone !== "Asia/Karachi" && " National holidays are built in for Pakistan only; for this zone add them in the Holidays tab."}</p>
      <Field label="Weekly off days (not counted as leave)">
        <div className="checks">{DAYS.map(([n, l]) => <label key={n}><input type="checkbox" checked={d.weekend.includes(n)} onChange={() => toggle(n)} />{l}</label>)}</div>
      </Field>
      <Field label="Leave year"><input className="ctl" value="1 January to 31 December (balances reset every January, no carry-forward)" disabled /></Field>
    </div>
  );
}

function LeaveRules({ d, set }) {
  const num = (v, min, max) => Math.max(min, Math.min(max, Number(v) || 0));
  return (
    <div className="card form">
      <div><h3>Leave rules</h3><p className="muted">Yearly allowance for each type. Employees cannot apply for more days than their balance.</p></div>
      <div className="numgrid">
        {LEAVE_TYPES.map(([k, l]) => (
          <Field key={k} label={`${l} (days per year)`}>
            <input className="ctl" type="number" min={0} max={365} value={d.allowances[k]} onChange={(e) => set({ allowances: { ...d.allowances, [k]: num(e.target.value, 0, 365) } })} />
          </Field>
        ))}
      </div>
      <Field label="Sick leave: maximum working days in one request">
        <input className="ctl" type="number" min={1} max={30} value={d.sickMaxDays} onChange={(e) => set({ sickMaxDays: num(e.target.value, 1, 30) })} />
      </Field>
      <p className="hint">A sick leave request longer than this is blocked when the employee applies. Weekends and public holidays are not counted.</p>
    </div>
  );
}

function Holidays({ d, set }) {
  const year0 = Number(todayIso(d.timezone).slice(0, 4));
  const [year, setYear] = useState(year0);
  const [nh, setNh] = useState({ date: "", name: "", kind: "public" });
  const [err, setErr] = useState("");
  const list = holidaysOfYear(year, d);
  const hidden = hiddenOfYear(year, d);

  function add(e) {
    e.preventDefault();
    if (!nh.date || !nh.name.trim()) return setErr("Enter a date and a name.");
    set({ customHolidays: [...d.customHolidays, { id: `c-${Date.now()}`, date: nh.date, name: nh.name.trim(), kind: nh.kind }] });
    setNh({ date: "", name: "", kind: "public" }); setErr(""); setYear(Number(nh.date.slice(0, 4)));
  }
  const flip = (h) => {
    const kind = h.kind === "public" ? "observance" : "public";
    if (h.custom) set({ customHolidays: d.customHolidays.map((c) => (c.id === h.id ? { ...c, kind } : c)) });
    else set({ holidayKinds: { ...d.holidayKinds, [h.id]: kind } });
  };
  const remove = (h) => h.custom ? set({ customHolidays: d.customHolidays.filter((c) => c.id !== h.id) }) : set({ hiddenHolidays: [...d.hiddenHolidays, h.id] });

  return (
    <>
      <div className="card form">
        <div className="between">
          <div><h3>Holidays</h3><p className="muted"><b>Public holiday</b> = office closed, not counted as leave. <b>Observance</b> = shown on the calendar only.</p></div>
          <select className="ctl" style={{ width: 110 }} value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Year">
            {[year0 - 1, year0, year0 + 1, year0 + 2].map((y) => <option key={y}>{y}</option>)}
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Holiday</th><th>Type</th><th /></tr></thead>
            <tbody>
              {list.map((h) => (
                <tr key={h.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{fmt(h.date, { weekday: "short", day: "numeric", month: "short" })}</td>
                  <td>{h.name}{h.approx && <span className="badge badge--approx" title="Islamic dates depend on moon sighting. Edit after the announcement.">Approx.</span>}{h.custom && <small className="muted" style={{ display: "block" }}>Added by Admin</small>}</td>
                  <td><span className={`badge badge--${h.kind}`}>{h.kind === "public" ? "Public holiday" : "Observance"}</span></td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <button type="button" className="btn btn--ghost btn-sm" onClick={() => flip(h)}>Make {h.kind === "public" ? "observance" : "public"}</button>{" "}
                    <button type="button" className="btn btn--ghost btn-sm" onClick={() => remove(h)}>{h.custom ? "Delete" : "Hide"}</button>
                  </td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={4} className="muted">No holidays for {year}.</td></tr>}
            </tbody>
          </table>
        </div>
        {hidden.length > 0 && <p className="muted">{hidden.length} hidden for {year}. <button type="button" className="btn btn--link" onClick={() => set({ hiddenHolidays: d.hiddenHolidays.filter((id) => !hidden.some((h) => h.id === id)) })}>Restore them</button></p>}
        <p className="hint">Eid, Ashura and Eid Milad-un-Nabi dates are listed for 2026 and 2027 and marked “Approx.” because they follow moon sighting. Hide the approximate ones and add the real dates once announced. Add other years’ Islamic holidays here yourself.</p>
      </div>
      <form className="card form" onSubmit={add}>
        <h3>Add a holiday</h3>
        <div className="hol-add">
          <Field label="Date"><input className="ctl" type="date" value={nh.date} onChange={(e) => setNh({ ...nh, date: e.target.value })} /></Field>
          <Field label="Name"><input className="ctl" value={nh.name} onChange={(e) => setNh({ ...nh, name: e.target.value })} placeholder="e.g. Eid ul Fitr (day 1)" /></Field>
          <Field label="Type"><select className="ctl" value={nh.kind} onChange={(e) => setNh({ ...nh, kind: e.target.value })}><option value="public">Public holiday</option><option value="observance">Observance</option></select></Field>
          <button className="btn btn-sm">Add</button>
        </div>
        {err && <p className="field__error" role="alert">{err}</p>}
      </form>
    </>
  );
}

function Notify({ d, set }) {
  return (
    <div className="card form">
      <div><h3>Email notifications</h3><p className="muted">Choose which events send an email.</p></div>
      <div className="checks" style={{ flexDirection: "column", gap: 10 }}>
        {NOTIFY_EVENTS.map(([k, l]) => (
          <label key={k}><input type="checkbox" checked={d.notifications[k]} onChange={(e) => set({ notifications: { ...d.notifications, [k]: e.target.checked } })} />{l}</label>
        ))}
      </div>
      <p className="hint">These choices are saved now. Emails will start going out when the email service is connected to the backend.</p>
    </div>
  );
}

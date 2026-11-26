import { useState } from "react";
import { PageHead } from "../components/ui.jsx";
import { useSettings } from "../settings/SettingsContext.jsx";
import { TIMEZONES } from "../data/settings.js";
import { dayOfWeek, fmt, holidaysOfYear, isWeekend, nowText, todayIso, upcoming } from "../data/holidays.js";

const EVENTS = {}; // { "2026-11-19": "approved" | "pending" } later filled from the user's leave requests
const pad = (n) => String(n).padStart(2, "0");

// Month view. "Today", weekends and holidays all follow the company time zone chosen in Settings.
export default function LeaveCalendar() {
  const { settings: s } = useSettings();
  const today = todayIso(s.timezone);
  const [ym, setYm] = useState(() => [Number(today.slice(0, 4)), Number(today.slice(5, 7))]);
  const [year, month] = ym;
  const go = (n) => { const t = year * 12 + (month - 1) + n; setYm([Math.floor(t / 12), (t % 12) + 1]); };

  const first = `${year}-${pad(month)}-01`;
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const offset = (dayOfWeek(first) + 6) % 7; // week starts on Monday
  const holidays = holidaysOfYear(year, s).filter((h) => h.date.startsWith(`${year}-${pad(month)}-`));
  const byDay = {};
  holidays.forEach((h) => { (byDay[h.date] ||= []).push(h); });
  const cells = [...Array(offset).fill(null), ...Array.from({ length }, (_, i) => `${year}-${pad(month)}-${pad(i + 1)}`)];
  const tzName = TIMEZONES.find(([k]) => k === s.timezone)?.[1] || s.timezone;
  const monthName = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const daysUntil = (date) => Math.round((new Date(`${date}T00:00:00Z`) - new Date(`${today}T00:00:00Z`)) / 86400000);

  return (
    <>
      <PageHead eyebrow="Plan ahead" title="Leave calendar" sub={`Your leave and holidays. Time zone: ${tzName} · ${nowText(s.timezone)}`} />
      <div className="split">
        <div className="card">
          <div className="between"><h3>{monthName}</h3>
            <div className="cal__nav">
              <button className="btn btn--ghost btn-sm" onClick={() => go(-1)} aria-label="Previous month">‹</button>
              <button className="btn btn--ghost btn-sm" onClick={() => setYm([Number(today.slice(0, 4)), Number(today.slice(5, 7))])}>Today</button>
              <button className="btn btn--ghost btn-sm" onClick={() => go(1)} aria-label="Next month">›</button>
            </div>
          </div>
          <p className="legend" style={{ marginTop: 10 }}>
            <i className="dot dot--holiday" style={{ marginLeft: 0 }} /> Public holiday <i className="dot dot--observance" /> Observance <i className="dot dot--wknd" /> Weekend <i className="dot dot--pending" /> Pending <i className="dot dot--approved" /> Approved
          </p>
          <div className="month">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <b key={i}>{d}</b>)}
            {cells.map((date, i) => {
              if (!date) return <span key={i} />;
              const hs = byDay[date] || [];
              const kind = hs.some((h) => h.kind === "public") ? "holiday" : hs.length ? "observance" : EVENTS[date] || "none";
              return (
                <span key={i} title={hs.map((h) => h.name).join(", ") || undefined}
                  className={`day day--${kind}${isWeekend(date, s) ? " day--wknd" : ""}${date === today ? " day--today" : ""}`}>{Number(date.slice(8))}</span>
              );
            })}
          </div>
        </div>
        <div className="stack">
          <div className="card card--green">
            <h3>{holidays.length ? `Holidays in ${monthName.split(" ")[0]}` : "No holidays this month"}</h3>
            <div className="hol-list">
              {holidays.map((h) => (
                <div className="hol-item" key={h.id}><div><b>{h.name}</b><small>{h.kind === "public" ? "Public holiday" : "Observance"}{h.approx ? " · date approximate" : ""}</small></div><span className="when">{fmt(h.date, { weekday: "short", day: "numeric", month: "short" })}</span></div>
              ))}
            </div>
          </div>
          <div className="card">
            <h3>Coming up</h3>
            <div className="hol-list">
              {upcoming(today, s, 5).map((h) => (
                <div className="hol-item" key={h.id}><div><b>{h.name}</b><small>{h.kind === "public" ? "Public holiday" : "Observance"}</small></div><span className="when">{fmt(h.date, { day: "numeric", month: "short" })}<br />{daysUntil(h.date) === 0 ? "today" : `in ${daysUntil(h.date)} days`}</span></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

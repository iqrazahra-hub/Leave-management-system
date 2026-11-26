import { COUNTRY_OF } from "./settings.js";

const pad = (n) => String(n).padStart(2, "0");
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
export const addDays = (s, n) => { const d = new Date(`${s}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const dayOfWeek = (s) => new Date(`${s}T00:00:00Z`).getUTCDay();

function easter(y) { // Meeus/Jones/Butcher algorithm
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return iso(y, Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1);
}

const PK_FIXED = [
  ["02-05", "Kashmir Solidarity Day", "public"], ["03-23", "Pakistan Day", "public"], ["05-01", "Labour Day", "public"],
  ["08-14", "Independence Day", "public"], ["12-25", "Quaid-e-Azam Day / Christmas", "public"],
  ["05-28", "Youm-e-Takbeer", "observance"], ["11-09", "Allama Iqbal Day", "observance"],
];
const INTERNATIONAL_FIXED = [["01-01", "New Year’s Day", "observance"], ["03-08", "International Women’s Day", "observance"]];

// [first day, number of days, name]. Moon-sighting dates: approximate.
const ISLAMIC = {
  2026: [["03-21", 3, "Eid ul Fitr"], ["05-28", 3, "Eid ul Adha"], ["06-25", 2, "Ashura"], ["08-26", 1, "Eid Milad-un-Nabi"]],
  2027: [["03-10", 3, "Eid ul Fitr"], ["05-17", 3, "Eid ul Adha"], ["06-15", 2, "Ashura"], ["08-15", 1, "Eid Milad-un-Nabi"]],
};

function builtIn(year, tz) {
  const pk = COUNTRY_OF[tz] === "PK";
  const out = [];
  const add = (date, name, kind, extra = {}) => out.push({ id: `${date}:${name}`, date, name, kind, ...extra });
  for (const [md, name, kind] of INTERNATIONAL_FIXED) add(`${year}-${md}`, name, kind);
  const e = easter(year);
  add(addDays(e, -2), "Good Friday", "observance"); add(e, "Easter Sunday", "observance");
  if (pk) {
    for (const [md, name, kind] of PK_FIXED) add(`${year}-${md}`, name, kind);
    for (const [md, days, name] of ISLAMIC[year] || []) {
      for (let i = 0; i < days; i++) add(addDays(`${year}-${md}`, i), name === "Ashura" ? `Ashura (${9 + i} Muharram)` : days > 1 ? `${name} (day ${i + 1})` : name, "public", { approx: true });
    }
  } else add(`${year}-12-25`, "Christmas Day", "observance");
  return out;
}

// All holidays of one year after applying the Admin's changes (hidden ones removed, changed types, custom ones added).
export function holidaysOfYear(year, s) {
  const base = builtIn(year, s.timezone).filter((h) => !s.hiddenHolidays.includes(h.id)).map((h) => ({ ...h, kind: s.holidayKinds[h.id] || h.kind, builtin: true }));
  const custom = s.customHolidays.filter((h) => h.date.startsWith(`${year}-`)).map((h) => ({ ...h, custom: true }));
  return [...base, ...custom].sort((a, b) => a.date.localeCompare(b.date));
}
export const hiddenOfYear = (year, s) => builtIn(year, s.timezone).filter((h) => s.hiddenHolidays.includes(h.id));

export const holidaysOn = (date, s) => holidaysOfYear(Number(date.slice(0, 4)), s).filter((h) => h.date === date);
export const isPublicHoliday = (date, s) => holidaysOn(date, s).some((h) => h.kind === "public");
export const isWeekend = (date, s) => s.weekend.includes(dayOfWeek(date));
export const isWorkingDay = (date, s) => !isWeekend(date, s) && !isPublicHoliday(date, s);

// Working days between two dates (both included), skipping weekends and public holidays.
export function workingDays(a, b, s) {
  if (!a || !b || b < a) return 0;
  let n = 0;
  for (let d = a; d <= b; d = addDays(d, 1)) if (isWorkingDay(d, s)) n++;
  return n;
}
// Public holidays that fall inside a range (to tell the employee what was skipped).
export function skippedHolidays(a, b, s) {
  if (!a || !b || b < a) return [];
  const out = [];
  for (let d = a; d <= b; d = addDays(d, 1)) out.push(...holidaysOn(d, s).filter((h) => h.kind === "public" && !isWeekend(d, s)));
  return out;
}
export function nextWorkingDay(from, s) { let d = from; for (let i = 0; i < 370 && !isWorkingDay(d, s); i++) d = addDays(d, 1); return d; }

// "Today" depends on the company time zone, not the computer's.
export const todayIso = (tz) => { try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date()); } catch { return new Date().toISOString().slice(0, 10); } };
export const nowText = (tz) => { try { return new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date()); } catch { return ""; } };
export const fmt = (date, opts = { day: "numeric", month: "short", year: "numeric" }) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });

// Upcoming holidays from a date (looks into next year too).
export function upcoming(from, s, count = 6) {
  const y = Number(from.slice(0, 4));
  return [...holidaysOfYear(y, s), ...holidaysOfYear(y + 1, s)].filter((h) => h.date >= from).slice(0, count);
}

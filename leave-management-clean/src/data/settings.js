// Admin settings. Saved in the browser for now (localStorage key "lms_settings");
// with a backend these two functions (loadSettings / saveSettings) become API calls.
import { isHex } from "../theme/palette.js";

export const PRESETS = {
  forest: { label: "Forest Green", primary: "#1e6b45", secondary: "#bfe3cc", accent: "#f5a524" },
  teal: { label: "Classic Teal", primary: "#176c63", secondary: "#b9ddd5", accent: "#f4c777" },
  ocean: { label: "Ocean Blue", primary: "#1d4e89", secondary: "#bcd6f0", accent: "#f59e0b" },
  sunset: { label: "Sunset", primary: "#b4491f", secondary: "#f6d5b8", accent: "#2f7d6b" },
};

export const FONTS = {
  jakarta: { label: "Plus Jakarta Sans", css: '"Plus Jakarta Sans", "Inter", system-ui, -apple-system, "Segoe UI", sans-serif' },
  inter: { label: "Inter", css: '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif' },
  system: { label: "System default", css: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  serif: { label: "Serif (Georgia)", css: 'Georgia, "Times New Roman", serif' },
};
export const TEXT_SIZES = { small: ["Small", 0.92], medium: ["Medium", 1], large: ["Large", 1.1] };
export const SIDEBARS = { light: "Light", tinted: "Soft (secondary color)", dark: "Dark (primary color)" };

// Time zone -> which country's national holidays are built in. Other zones get the international days only;
// Admin can add that country's holidays in Settings > Holidays.
export const TIMEZONES = [
  ["Asia/Karachi", "Pakistan (Asia/Karachi)"], ["Asia/Dubai", "United Arab Emirates (Asia/Dubai)"], ["Asia/Riyadh", "Saudi Arabia (Asia/Riyadh)"],
  ["Asia/Kolkata", "India (Asia/Kolkata)"], ["Europe/London", "United Kingdom (Europe/London)"], ["America/New_York", "US Eastern (America/New_York)"],
];
export const COUNTRY_OF = { "Asia/Karachi": "PK" };

export const LEAVE_TYPES = [["annual", "Annual leave"], ["sick", "Sick leave"], ["casual", "Casual leave"]];
export const NOTIFY_EVENTS = [["submitted", "Leave request submitted"], ["approved", "Leave approved"], ["rejected", "Leave rejected"], ["cancelled", "Leave cancelled"], ["balance", "Leave balance updated"]];

export const DEFAULTS = {
  theme: "forest", ...PRESETS.forest, fontFamily: "jakarta", textSize: "medium", sidebar: "light",
  appName: "Leave Management System", companyName: "Northstar Studio", logo: "",
  timezone: "Asia/Karachi", weekend: [0, 6], // 0 = Sunday ... 6 = Saturday
  allowances: { annual: 20, sick: 10, casual: 10 }, sickMaxDays: 2,
  customHolidays: [], hiddenHolidays: [], holidayKinds: {},
  notifications: { submitted: true, approved: true, rejected: true, cancelled: true, balance: true },
};

const KEY = "lms_settings";
export function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {};
    const m = { ...DEFAULTS, ...s, allowances: { ...DEFAULTS.allowances, ...s.allowances }, notifications: { ...DEFAULTS.notifications, ...s.notifications } };
    for (const k of ["primary", "secondary", "accent"]) if (!isHex(m[k])) m[k] = DEFAULTS[k];
    if (!FONTS[m.fontFamily]) m.fontFamily = DEFAULTS.fontFamily;
    if (!TEXT_SIZES[m.textSize]) m.textSize = DEFAULTS.textSize;
    if (!SIDEBARS[m.sidebar]) m.sidebar = DEFAULTS.sidebar;
    return m;
  } catch { return { ...DEFAULTS }; }
}
export function saveSettings(s) { localStorage.setItem(KEY, JSON.stringify(s)); }

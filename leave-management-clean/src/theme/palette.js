// Turns three chosen colors (primary = dark green, secondary = light green, accent) into the full set of
// CSS variables the app uses, for BOTH light and dark mode. Admin picks 3 colors; this does the rest.
const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
export const isHex = (s) => /^#[0-9a-f]{6}$/i.test(s || "");
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hex = ([r, g, b]) => `#${[r, g, b].map((v) => clamp(v).toString(16).padStart(2, "0")).join("")}`;
// mix(a, b, t): t = 0 gives a, t = 1 gives b
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
const luminance = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
// White text on dark colors, near-black text on light colors, so buttons stay readable whatever Admin picks.
export const readableOn = (bg) => (luminance(bg) > 0.4 ? "#10201d" : "#ffffff");
const alpha = (h, a) => `rgba(${rgb(h).join(", ")}, ${a})`;

const block = (vars) => Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`).join("\n");

export function paletteCss({ primary, secondary, accent }) {
  const W = "#ffffff", K = "#000000";
  const common = {
    "--accent": accent, "--brand": primary, "--brand-dark": mix(primary, K, 0.12), "--brand-soft": mix(primary, secondary, 0.25),
  };
  const light = {
    ...common,
    "--bg": mix(secondary, W, 0.9), "--surface-2": mix(secondary, W, 0.95), "--ring": alpha(primary, 0.18),
    "--green-900": mix(primary, K, 0.1), "--green-700": primary,
    "--btn": primary, "--btn-hover": mix(primary, K, 0.15), "--on-brand": readableOn(primary),
    "--tint": mix(secondary, W, 0.6), "--tint-2": mix(secondary, W, 0.25),
    "--bar": mix(secondary, W, 0.1), "--bar-fill": mix(secondary, primary, 0.35), "--bar-track": mix(secondary, W, 0.7),
    "--accent-soft": mix(accent, W, 0.78), "--accent-ink": mix(accent, K, 0.5),
  };
  const btnDark = mix(primary, W, 0.1);
  const dark = {
    ...common,
    "--bg": mix(primary, K, 0.88), "--surface": mix(primary, K, 0.82), "--surface-2": mix(primary, K, 0.78),
    "--line": mix(primary, K, 0.55), "--line-soft": mix(primary, K, 0.68), "--ring": alpha(secondary, 0.3),
    "--green-900": mix(primary, K, 0.35), "--green-700": mix(secondary, W, 0.1),
    "--btn": btnDark, "--btn-hover": mix(primary, W, 0.22), "--on-brand": readableOn(btnDark),
    "--tint": mix(primary, K, 0.6), "--tint-2": mix(primary, K, 0.45),
    "--bar": mix(primary, K, 0.3), "--bar-fill": mix(primary, secondary, 0.45), "--bar-track": mix(primary, K, 0.65),
    "--accent-soft": mix(accent, K, 0.72), "--accent-ink": mix(accent, W, 0.35),
  };
  // Same specificity as tokens.css and injected later, so these win.
  return `:root[data-theme="light"], :root:not([data-theme]) {\n${block(light)}\n}\n:root[data-theme="dark"] {\n${block(dark)}\n}`;
}

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from "react";
import { FONTS, TEXT_SIZES, loadSettings, saveSettings } from "../data/settings.js";
import { paletteCss } from "../theme/palette.js";

// Holds the Admin's settings and APPLIES them to the whole app:
//  colors -> a <style> tag with CSS variables (light + dark), font -> --font-sans, text size -> zoom,
//  sidebar style -> data-sidebar on <html>.
// The Settings page can "preview" unsaved changes; leaving the page without saving restores the saved look.
const SettingsContext = createContext(null);
export const useSettings = () => useContext(SettingsContext);

function apply(s) {
  let tag = document.getElementById("lms-theme");
  if (!tag) { tag = document.createElement("style"); tag.id = "lms-theme"; document.head.appendChild(tag); }
  const zoom = TEXT_SIZES[s.textSize][1];
  tag.textContent = `${paletteCss(s)}\n:root { --font-sans: ${FONTS[s.fontFamily].css}; --zoom: ${zoom}; }`;
  document.documentElement.dataset.sidebar = s.sidebar;
  document.body.style.zoom = zoom === 1 ? "" : String(zoom);
}

export function SettingsProvider({ children }) {
  const [saved, setSaved] = useState(loadSettings);
  const [preview, setPreview] = useState(null);
  const settings = preview || saved;
  useLayoutEffect(() => apply(settings), [settings]);
  const save = useCallback((next) => { saveSettings(next); setSaved(next); setPreview(null); }, []);
  const value = useMemo(() => ({ settings, saved, save, preview: setPreview }), [settings, saved, save]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

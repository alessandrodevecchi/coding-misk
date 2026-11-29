// The app theme as one direct choice (theme-alu D8): NEON, HW, LIGHT, ALU and GRAFITE (the dark ALU). GRAFITE sets
// data-ui="alu" and data-alu="dark" on <html>, so the ALU rules and the code theme's Automatic serve both.
// The old settings «Follow the system» (coding-misk-ui-follow) and the ALU variant (coding-misk-ui-alu: light, dark,
// system) become, once, the theme they showed at that moment; the no-flash script in index.html does the same without
// writing. Pure; the browser check is tools/check-settings.cjs.
export const UIS = ['neon', 'hw', 'light', 'alu', 'grafite'];
export const UI_KEY = 'coding-misk-ui';
export const OLD_KEYS = ['coding-misk-ui-follow', 'coding-misk-ui-alu'];

// get(key) → stored value (parsed) or null; sysLight: the system prefers light now.
// → { ui, migrated }: the theme to use and whether old keys were read (the caller stores ui and removes OLD_KEYS)
export function pickUi(get, sysLight) {
  const follow = get('coding-misk-ui-follow') === true, tone = get('coding-misk-ui-alu');
  let ui = get(UI_KEY);
  if (follow) ui = sysLight ? 'light' : 'neon';
  else if (ui === 'alu' && (tone === 'dark' || (tone === 'system' && !sysLight))) ui = 'grafite';
  if (!UIS.includes(ui)) ui = 'neon';
  const migrated = OLD_KEYS.some(k => get(k) !== null && get(k) !== undefined);
  return { ui, migrated };
}

// the attributes on <html> for a theme: data-ui and, for GRAFITE, data-alu="dark"
export const uiAttrs = ui => (ui === 'grafite' ? { ui: 'alu', alu: 'dark' } : { ui, alu: null });

## 1. Measure before

- [x] 1.1 Startup weight on the production build with `weight.cjs`, plus requests, ready mark, long tasks and script time; first Play to first sound at 2 s and 8 s after load

## 2. Lazy tabs

- [x] 2.1 Loader per tab (D1); Guide, Decode, Settings and Voci with `import()`, created and rendered on first open
- [x] 2.2 Lessons, References and the Guide's cards built on first open; language change rebuilds only built tabs (D2)
- [x] 2.3 `virtual:guide-help` for the "?" buttons (D3)
- [x] 2.4 Callers wait for the tab: backup's Decode records, `openGuide`, "Show me", `openVoices`; check globals as getters (D4)

## 3. Verify

- [x] 3.1 Same measurements after; every `npm run check:*` that runs without a browser, `npm run build`
- [x] 3.2 Browser checks for the tabs touched: startup, modes, decode, settings, voices tab, guide links; first open of every tab; first Play time
- [x] 3.3 DEVLOG entry (Italian), AGENTS.md line if a check changes

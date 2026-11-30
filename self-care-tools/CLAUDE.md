# Steady — self-care tools demo

- Working directory: `C:\Hack\steady` (git repo, branch `main`, no remote yet).
- Static site with no build step. Preview with `npx http-server C:\Hack\steady` (config is in `C:\Hack\.claude\launch.json`).
- Scope: five tools. Breathe, Untangle and Reach Out (Abel cut everything else on 2026-10-27, see PRD non-goals), plus Walk through it (2026-11-19: three team readings as branching steps; its faith steps are optional questions) and Feelings match (2026-11-20: a demo of the app's on-device feeling classifier).
- Never add storage, analytics, or network calls without a privacy review (PRD R1).
- Live at https://steady-self-care.netlify.app (Netlify, manual CLI deploy). Deploy with `sh build.sh` and then `netlify deploy --prod --dir dist --no-build`. See DEPLOYMENT.md. Committing does not deploy.
- `_headers` sets a strict CSP (no inline scripts, `connect-src 'none'`, fonts and styles from this site only). New external resources must be added to it.
- Need help now and Talk to someone never dial: this is a demo, as in the app's demo mode. Urgent choices open Talk to someone directly, not Reach Out.

| File | What |
|---|---|
| `js/app.js` | Router, menu, and shared helpers |
| `js/breathe.js`, `js/untangle.js`, `js/reachout.js` | The first three tools; their content is in arrays at the top of each file |
| `js/stories.js`, `js/stories-content.js` | Walk through it; all its wording and paths are in `stories-content.js` (keep the crisis list in step with `src/content/content.json`) |
| `walkthroughs/` | Team review page for the same paths, with a live path map (`/walkthroughs/`) |
| `js/help-content.js` | Need help now and Talk to someone: wording, verified numbers and example contacts copied from `src/content/content.json` |
| `js/emotion.js`, `js/emotion-data.js` | Feelings match. `emotion-data.js` is generated from the app's classifier (matching-classifier @ f7b7756) by `tools/sync-emotion-model.js`, which is not in this repo yet: do not edit it by hand. When it is loaded, Walk through it and Reach Out use its stronger crisis check |
| `css/styles.css` | All styles and tokens, in the Expo app's v3 style (palette from `src/theme.ts`); DM Sans is bundled in `fonts/` |

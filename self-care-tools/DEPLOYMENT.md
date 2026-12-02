# Deployment — Steady demo

- **Live:** https://steady-selfcare-demo.netlify.app
- **Host:** Netlify, project `steady-selfcare-demo` (site ID `878eac66-bec7-42a6-a6ae-fc44a6320e2e`), on Abel's own account (team "Abel K Thomas's team", Free plan, slug `abel-k-thomas`).
  - It moved here on 2026-11-20 from the church team ("MIddle East Revival Church Website"). That team's 300 free credits a month are shared with www.middleeastrevival.org, and running out would pause every project on it.
- **Dashboard:** https://app.netlify.com/projects/steady-selfcare-demo
- **Credits:** the Free plan gives 300 credits a month, and each production deploy costs 15. Group changes into one deploy, and ask Abel before deploying.
- **Visitor access:** new projects on this team start private (team login). It was turned off with `netlify api updateSite` (`sso_login: false`) so anyone with the link can open it. Check this again after creating any new project.
- This is a manual CLI deploy with no Git continuous deployment, so committing does **not** update the live site.

## The older site (church team)
- https://steady-self-care.netlify.app, project `steady-self-care` (site ID `cff45845-c208-4906-9fa2-2ae53288ca7a`) on the church team. The CLI here is logged in to Abel's own account, so deploy it through the Netlify connector: `deploy-site` with that site ID gives an `npx @netlify/mcp` command; run it from `dist/` after `sh build.sh`. Last updated 2026-12-02. Its deploys use the church team's shared credits.

## GitHub copy
- The demo is mirrored in `asaidildeniz/steady-hackdubai-2026` (public), branch `interactive-stories`, folder `self-care-tools/`. Copy the tracked files except `drafts/`, `dist/` and `tools/`, and leave personal email addresses out of the public copy.

## Deploy steps
1. Run the regression checklist in TEST.md, plus the pre-deploy checklist in the global standards.
2. Build the public folder. This copies only `index.html`, `_headers`, `css/` and `js/` into `dist/`, so no `.md` docs ship:
   ```bash
   sh build.sh
   ```
3. Deploy (the folder is already linked through `.netlify/state.json`, which is gitignored):
   ```bash
   netlify deploy --prod --dir dist --no-build --message "what changed"
   ```
4. Open the live URL and check all three tools. Then confirm a doc URL such as `/PRD.md` returns 404.

## Security headers
`_headers` is copied into `dist/` and applied by Netlify:
- **Content-Security-Policy:**
  - Scripts: own origin only, with no inline scripts. This is why `Steady.start()` lives in `js/start.js`.
  - Styles and fonts: own origin only (DM Sans is bundled).
  - `connect-src 'none'`: the page cannot send data anywhere.
  - `frame-ancestors 'none'`.
- **Other headers:** `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` (camera, microphone and geolocation off), and HSTS.

If you add a new external resource, update the CSP or it will be blocked.

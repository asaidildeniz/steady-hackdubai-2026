# Steady (HACK2026 Dubai)
Expo + TypeScript + Expo Router prototype for a gentle student well-being app. Full brief: docs/STEADY_BUILD_GUIDE.md.

Hard rules: adults only (18+), no accounts, no network calls, no analytics, nothing leaves the phone.
Exception (developer's decision 2026-12-02, matching plan docs/MATCHING_PLAN.md): pastors and counsellors may sign in (Supabase email code) and connect Calendly. All network code stays in src/lib/server.ts (privacy.test.ts enforces it), Calendly secrets live only in Supabase functions, the sign-in is kept in memory, and students still have no account and send nothing (they only read approved helpers' free times and book on Calendly). Still needs the team lead's, content reviewer's and a privacy sign-off before real use.
Only persisted value is the AsyncStorage key steady.welcomeSeen. Never store mood, age answer or any text.
All wording, moods, contacts and helplines live in src/content/content.json (reviewer edits it, not code).
Never show an unverified or empty phone number as tappable, and never invent realistic numbers.
Need help now is one tap away on every screen as a quiet white "Need help now" link, top right (developer's decision 2026-11-11 for the mentors' checklist 04; it replaces the 2026-11-05 "no pill" rule). Only Need help now itself and the Demo screen hide it. It is also reached from typed crisis phrases and "I don't feel safe right now" on Home. Emergency numbers never dial in demo mode. Breathing must work offline.
No streaks, points, badges, push notifications or pop-ups. Tone: honest, gentle, never preachy.
Do not add dependencies beyond the guide without asking.
Exception: test devDependencies jest, jest-expo, @types/jest, @testing-library/react-native.
Approved by the developer (2026-10-29): expo-keep-awake, used only on the Breathing screen.
Approved by the developer (2026-12-02): @supabase/supabase-js, react-native-url-polyfill, expo-web-browser (helper sign-in and Calendly).
Approved by the developer (2026-11): react-native-executorch, react-native-blob-util, react-native-worklets, expo-asset, expo-dev-client, expo-build-properties (on-phone matching model); react-native-svg and expo-font with bundled DM Sans (v3 design); @shopify/react-native-skia and react-native-reanimated for the water-orb shader (Steady's own SkSL, no third-party shader code).
No real student stories or personal data in any file (PRODUCT.md, specs and plans included).

## Tools (the guide and hard rules always win; flag any plugin conflict, then follow the guide)
- Superpowers: the guide is the approved design, no open-ended brainstorming. Check each phase against sections 9-10, write a short plan, execute, stop for review after every phase. Plain git branch per phase, no worktrees, no visual companion.
- Ponytail (default): reuse React Native/Expo first, small components. Never remove content.json, the verified-number gate, accessibility labels or offline behaviour.
- Tests: write them first (red, then green) only where a mistake hurts: mood-group routing, age gate, storage writes only steady.welcomeSeen, empty/unverified numbers never tappable. No layout or styling tests.
- UI UX Pro Max: design-system/steady/MASTER.md is for spacing, touch targets, accessibility and anti-patterns only. Palette and type come from the developer's v3 screens (src/theme.ts): DM Sans bundled in assets/fonts, never downloaded at runtime; tone from guide section 7.
- Impeccable: review only. Allowed: critique, audit, clarify, harden, distill, quieter, polish. Never bolder, delight, colorize, animate or overdrive.
- Impeccable product facts come only from guide sections 2, 3 and 7. DM Sans is bundled on purpose (offline). Its detector targets web CSS, so its findings here are advice only.

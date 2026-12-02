# Steady — Self-Care Tools Demo · PRD

_Created 2026-10-27._

## Goal
A small, polished, interactive demo of three self-care tools from the Steady concept,
good enough to show the team and others on a phone or laptop. It proves the idea:
"a practical next step when life feels heavy."

## Audience
- Primary: the Steady team, mentor/counsellor reviewers, and potential partners watching a demo.
- Secondary (future): students facing stress, overthinking, or loneliness.

## Requirements
**General**
- R1. Static site, no backend, no accounts, no AI, no analytics. Nothing a user types leaves the device or is stored.
- R2. A simple menu with three tool cards. Each card names the problem it helps with and the duration.
- R3. Mobile-first and responsive. Works with light and dark mode, the keyboard, and reduced motion.
- R4. A footer disclaimer on every screen: demo, self-help only, not professional care.
- R5. You can leave any tool at any step (Back / Exit).

**Tool 1: Breathe (stress / anxiety)**
- R6. Three patterns: Gentle (NHS-style, in 4 / out 5), Calming sigh (inhale, top-up, long exhale), Box (4-4-4-4).
- R7. Duration choice: 1, 2, or 3 minutes. Pause, resume, and stop.
- R8. An animated circle synced to the phases, with a text cue and remaining time. Optional soft chime and vibration (off by default).
- R8a (added 2026-11-03, Abel's request). Soft background white noise during the session, on by default. It is generated in the browser, swells gently with each breath in, can be switched off on the setup screen or mid-session, and fades out at the end.
- R9. Reduced-motion users get the text and a progress cue instead of the scaling animation.
- R10. A finish screen with a "How do you feel now?" check (better / same / worse) and a closing message for each answer.

**Tool 2: Untangle (overthinking / negative thoughts)**
- R11. A six-step wizard with a progress bar: thought → defusion ("I'm having the thought that…") → facts vs guesses → friend's view → balanced thought → next step and when.
- R12. Tappable example thoughts so the demo can be run quickly.
- R13. A summary card (original → balanced → next step) with Copy.

**Tool 3: Reach Out (loneliness)**
- R14. An optional 30-second self-compassion moment (three lines), which can be skipped.
- R15. Three needs: someone to listen / reconnect with a friend / talk to someone I trust.
- R16. Two or three editable message templates per need, with a casual or open tone toggle.
- R17. Copy, plus native Share where it's supported.
- R18. A gentle line below: if things feel like too much, talk to someone you trust or a professional.

**Tool 4: Feelings match (demo, added 2026-11-20 at Abel's request)**
- R19. A person types how they feel. The page shows the one of 14 feelings Steady's classifier matched it to, how sure it is, the words it was based on, and which page and tool the app would open.
- R20. Safety first: a sentence that matches the app's exact crisis phrases, or the model's suicidal score, shows a "Need help now" card with 999 and 998 instead of a feeling.
- R21. When the model isn't sure, it asks "Which of these is closest?" instead of guessing. "Not quite?" lets the person choose another feeling.
- R23 (2026-11-20). The suicide check leads. If a sentence could be about suicide, the safety card (Need help now, 998 and 999) comes first, with the feelings it may also be underneath.
- R24 (2026-11-20). Feelings are ranked like search results, closest first. Under 80% sure, the close ones are shown under the match. Okay is never offered under a hard feeling.
- R25 (2026-11-20). Within a feeling, a sub-topic picks the closest writing. Faith has four sub-topics (three writings still to come), and Lonely, Rejected or left out, and Insecure have a "God loves you" slot.
- R26 (2026-11-20). The whole demo looks like the Expo app's v3 screens.
- R27 (2026-11-20). Walk through it, the developer's branching readings tool from `interactive-stories`, is part of the demo, and its typed answers get the same crisis check as Feelings match.
- R28 (2026-11-25). Two STEADY-Content #1 writings, "When you feel isolated" and "When your grades aren't going well", are in Walk through it, told by a companion (placeholder name Maya) and Pip. The writing's sentences stay word for word; Pip never speaks on a serious line, and safety screens have no pictures. Draft wording, waiting for Abel's and the counsellor's review.
- R29 (2026-12-02, approved: Read throughs by Abel, Maya and Pip by the counsellor). Every story in Walk through it offers **Read through** (one calm page) or **Walk through with Maya and Pip**. All five walk-throughs are told by Maya and Pip, with the readings' lines unchanged and Pip silent on serious screens (on faith, until "a little break").
- R22. The model is the app's own (branch `matching-classifier`), copied in by `tools/sync-emotion-model.js`. It runs in the browser only, and nothing is stored or sent.

## Success criteria
- All three tools complete end to end on phone and desktop, with no console errors.
- A first-time viewer can finish any tool in under 3 minutes without instructions.
- Wording feels warm and non-clinical. The counsellor review is still pending (see TODO).

## Non-goals
- No home screen or mood check-in, no Get Support page, no faith toggle, no accounts, no persistence, no chat or AI.
  These were cut by Abel on 2026-10-27: tools only.
- Not clinically validated triage or treatment.

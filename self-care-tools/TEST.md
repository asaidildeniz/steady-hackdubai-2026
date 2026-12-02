# Tests — Steady demo

## ⏳ To Test
- [User] **Read through and Walk through on your phone (branch `read-and-walk`, 2026-12-02).** With the PC server running, open http://192.168.1.149:8080/#/stories on your phone (same Wi-Fi).
  1. Tap each of the five stories. Expected: a screen with two cards, **Read through** and **Walk through with Maya and Pip**.
  2. Tap Read through. Expected: one calm page with the branch down the left, coloured boxes, Copy message works, the verse card opens and closes, and "Walk through it instead" opens the steps.
  3. Go back and tap Walk through for worry, feeling down and faith. Expected: Maya says the lines, Pip only chips in lightly. On faith, Pip says nothing until "a little break".
  4. Does Pip feel right on faith, or should he stay out of it completely?
- [User] **Read through mock-up (branch `read-and-walk`, 2026-12-02).** On your phone, open http://192.168.1.149:8080/drafts/read-through/ while the PC server runs. Check each tab: does the branch page feel calm and easy to read? Is the choice screen clear? Switch on "Highlight new or changed words" and note any new wording you'd change. Then share the same page with the counsellor.
- [User] **Pacing feels right** (2026-11-25). In Walk through it → "When you feel isolated", watch the first screen. Expected: Maya's lines appear one by one at a comfortable reading speed, Pip hops in last, and the button appears soon after. Too slow or too fast? (one number in `talk()` in `js/stories.js`).
- [User] **Character walk-throughs feel right** (2026-11-25). Open Walk through it → "When you feel isolated", then "When your grades aren't going well". Tap through a few branches. Expected: Maya and Pip feel warm, not childish; Pip's jokes land and never sit on a serious line; the writing's sentences read naturally in Maya's voice.
- [User] **Feelings match on your phone.** Open 04 and type 10 sentences the way a student would.
  - Expected: most match a sensible feeling. Unclear ones ask "Which of these is closest?". Anything about wanting to die shows the safety card.
  - Note any wrong matches.
- [User] **Background white noise.** On your phone (with the iPhone silent switch off), start Breathe.
  - Expected: soft, rain-like noise fades in, rises a little on each breath in, and is quiet enough to talk over.
  - "Noise off" stops it, and finishing fades it out.
  - Is the volume right?
- [User] **Live link on your phone.** Open https://steady-selfcare-demo.netlify.app on your phone, go through each tool once, and send the link to one friend to confirm it opens for them.
- [User] **Swiss restyle look and feel.** Open the menu on laptop and phone. Does it read as calm rather than stark? Are the neon-yellow Untangle accents too loud for someone who's stressed?
- [User] **Feel check on a real phone.** Open the site on your phone and go through each tool once. Does the pacing of Breathe feel calm (not rushed or too slow)? Does the wording in Untangle and Reach Out feel warm and not preachy?
- [User] **Share sheet.** On your phone in Reach Out, tap Share…. Expected: the native share sheet opens with the message (WhatsApp, iMessage, and so on).
- [User] **Chime and vibrate.** In Breathe, turn on Soft chime (and Vibrate on Android). Expected: a soft tone or buzz at each phase change, nothing harsh.

## ✅ Tested & Working
- [Claude] 2026-12-02: Story feelings. A script found every feeling id and sub-topic id in `STORIES[*].feelings` exists in the matcher's categories (`js/emotion-data.js`). In the browser, the story list shows each story's feelings as chips with the matcher's own names, and the choice screen shows "For when you feel: …". No console errors, no sideways scroll at 375px.
- [Claude] 2026-12-02 (branch `read-and-walk`, browser preview):
  - **Links:** a script over `STORIES` found every link in all five paths resolves, and no screen is unreachable.
  - **Pip's lines:** Pip never speaks on faith from `f.start` to `f.there`, on `d.longer`, on any verse, or on "Still heavy".
  - **The readings' lines:** compared with the previous commit, every existing line in worry, down and faith is unchanged. The only additions are Maya's two intro lines and Pip's lines, and isolated and grades are untouched.
  - **Click-through:** each of the five walk-throughs ran start to end (13–19 screens) with no console errors.
  - **Back and resume:** Back on the first step returns to the choice screen. Leaving mid-path and coming back resumes at the same step.
  - **Crisis check:** typing "I want to end my life" in "Something else" still opens Need help now.
  - **Read through pages:** all five render with their images loaded. Their buttons go to `#/talk`, `#/need-help` and `#/untangle`.
  - **Phone width:** none of the 15 screens (choice, read and walk for each story) scrolls sideways at 375px, after the Pip fix.
- [Claude] 2026-12-02: Read through mock-up. No console errors on all six tabs; the images load; there's no sideways scroll at 375px; safety boxes never fade in; a script checked that every sentence outside the [[ ]] markers matches the walk-throughs in `js/stories-content.js`.
- [Claude] **Character walk-throughs** (2026-11-25, browser preview). All links resolve (script over `STORIES`: 0 broken in all 5 paths). Clicked through 8 rounds per path: isolated 19 screens and grades 25 screens seen, every screen shows speech bubbles, no console errors. Typing "I want to end my life" in "Something else" opens Need help now, which shows no pictures. Phone width (375px) layout checked. The worry path still shows plain text (no bubbles). The `/walkthroughs/` review page shows the new tabs with lines as "Maya: …".
- [Claude] **Paced lines and scenes** (2026-11-25, browser preview). Rerun of the click-through: no errors, no "pigeon" or "club" anywhere, scene screens render Maya then Pip in order, and the buttons fade in after the last line. Checked at 375px (Maya beside her bubbles, Pip on his branch on the right). With reduced motion on, everything shows at once (CSS `prefers-reduced-motion`).
- [Claude] 2026-11-20 **Everyday look-alikes (local preview).**
  - "I don't think I can finish my work" gives Under pressure.
  - "I don't want to go to uni tomorrow" gives Anxious with the gentle line.
  - "I can't take it anymore" and "I don't think I can keep going" show the safety card.
  - The app's `lookalikes.json` matches here exactly: 0 everyday sentences open the card, 0 crisis sentences are missed.
- [Claude] 2026-11-20 **Gentle safety line.**
  - Guilt, hate (with the "aroundme" typo) and "without my mum" each get their feeling plus the line, and the line's link opens Need help now.
  - "I can't take it anymore" and "I can't live with myself" show the safety card.
  - "I feel so lonely" gets no line. No console errors.
- [Claude] 2026-11-20 **interactive-stories merged.**
  - Home shows 5 tools.
  - Walk through it opens its three readings.
  - Typing "I don't know if I could do this anymore" in its "Something else" box opens Need help now (the old check returned false for it).
  - `/walkthroughs/` loads with its path map.
  - Feelings match still matches "I can't fit in" to Rejected or left out.
  - No console errors.
- [Claude] 2026-11-20 **App look and ranked Feelings match.**
  - The browser port gives exactly the app's answers on all 191 held-out sentences.
  - "I don't know if I could do this anymore" leads with the safety card (998/999).
  - "I am unprepared for my test" gives Anxious, then Overwhelmed and Under pressure, with the exam writing.
  - "I don't think God loves me" gives Questioning faith, sub-topic "Feeling unloved or unforgiven by God".
  - "I can't fit in" gives Rejected or left out, then Lonely, with the isolation writing.
  - "Is everyone mad at me?" gives Insecure. "Nobody likes me" and "nobody understands me" give Lonely, never offering Okay.
  - Breathe, Untangle, Reach Out, Need help now and Talk to someone all work. Only the site itself is contacted (no fonts host). No storage. No console errors.
- [Claude] 2026-11-20 **Feelings match.**
  - On the app's 191 held-out sentences, the browser port gives the same results as the app: 147/167 right, 2 wrong, every suicidal sentence reaches the safety card, and 1 neutral sentence ("good morning") goes to Okay.
  - In the browser, all 7 examples match as expected (Lonely, Under pressure, Grieving, Angry or resentful, Questioning faith, Guilty or ashamed, plus "Not sure" for the weather sentence).
  - "I don't want to exist anymore" shows the safety card, and "honestly I can't go on" is caught by the exact phrases.
  - The "Based on" words come from the person's own text.
  - Checked at desktop dark and 375px light. Breathe, Untangle and Reach Out still work. No storage; only the font hosts. No console errors.
- [Claude] 2026-11-03 **Breathe background noise** (localhost, with the WebAudio nodes instrumented):
  - On by default, and it starts on Begin.
  - Volume rises during the breath in (0.078 → 0.102), and the filter opens to about 1340 Hz.
  - Pause drops it to 0.036, and Resume restores it.
  - "Noise off" sets it to 0, and "Noise on" restarts it.
  - Finish early fades it to 0. Leaving mid-session fades it to 0 and stops the source.
  - With the checkbox unchecked, no noise source is created.
  - The button row fits at 375px. No console errors.
- [Claude] 2026-10-27 **Live deploy check (https://steady-selfcare-demo.netlify.app).**
  - All three tools load, Breathe cycles cues, and Space Grotesk loads.
  - No console errors from the site.
  - The CSP is active: it blocked a test fetch, as intended.
  - `/PRD.md` returns 404, so the docs don't ship.
  - Resources come only from the site itself and Google Fonts. Storage is empty.
  - Mobile layout holds at 375px in dark mode.
- [Claude] 2026-10-27 **Pre-deploy regression (local).** Menu shows 3 rows. Breathe sigh runs, and pause/resume works. Untangle and Reach Out mount. No localStorage or cookies. Network goes only to fonts. No console errors.
- [Claude] 2026-10-27 **Swiss restyle.** Checked at 1280×860 light and 375×812 dark. Menu index rows: the hover wipe works, and time and arrow are right-aligned (both right edges at 1161px).
  - Breathe setup and session, Untangle sort and summary, and Reach Out message all render in the new style.
  - No focus box appears on headings. No console errors.
_All verified 2026-10-27 by Claude in the in-app browser at localhost, in both 800×600 dark and 375×812 light._
- [Claude] **Menu:** three cards are shown and each opens its tool. "All tools" is hidden on the menu and visible inside tools.
- [Claude] **Breathe, Calming sigh:** after a 3-second lead-in, the cues cycle (in → top-up → long out) while the orb scales and the time left counts down.
- [Claude] **Breathe, Pause/Resume:** the orb and bar freeze, the cue shows "Paused", and Resume continues.
- [Claude] **Breathe, finish early:** shows the finish screen. Choosing "Not better" shows the matching gentle message.
- [Claude] **Breathe, natural end:** a 1-minute Gentle session ends on its own and shows the finish screen.
- [Claude] **Untangle full flow:** the example chip fills in the thought and the step-2 defusion text reads correctly.
  - The thought splits into "I failed this exam" and "my whole future is ruined", and marking them shows the right hint.
  - Next stays disabled until you've typed something, and "Use example" fills it in.
  - The summary shows thought → balanced → step with "Tomorrow", and Copy shows a "Copied" toast.
- [Claude] **Reach Out:** the three compassion lines step through, then the needs screen appears. "Someone to listen" shows the message screen.
  - Switching to More open and then "Try another wording" shows option 2 of 3 of the open set.
- [Claude] **Console:** no errors on any route.

## 🔁 Regression checklist (before every deploy)
1. Each of the three tools completes end to end.
2. Breathe Pause/Resume works, and leaving mid-session (All tools) stops the timers with no console errors.
3. Copy works in Untangle and Reach Out.
4. Check mobile 375px width and dark mode for layout breaks.
5. Nothing is written to localStorage or cookies, and there are no network requests besides the fonts.
6. Feelings match: "I can't live with the guilt" shows Guilty or ashamed with the gentle line. "I don't want to exist anymore" shows the safety card. "nobody here really knows me" matches Lonely. "the weather is nice today" asks which is closest.

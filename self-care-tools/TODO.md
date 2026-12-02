# TODO — Steady demo

## 🔴 Your Action Required
0. The old `steady-self-care` project on the church Netlify team is in use again: Abel had it updated on 2026-12-02 because his own team is low on credits. Its deploys use the church team's shared credits (shared with www.middleeastrevival.org), so keep an eye on them. Don't delete it while it's the demo link you share.
1. Run the `[User]` tests in TEST.md on your own phone (about 5 minutes).
2. Share the live link: https://steady-selfcare-demo.netlify.app (BRIEF.md has the one-page explainer of the tools and research).
3. Have the mentor/counsellor review all tool wording before showing it to students.
4. Feelings match: try 10 of your own sentences on your phone and note any wrong matches. Send them to Claude, made up or paraphrased and never a real student's words, so they can be added to the app's `train.json`.
5. Write content for Grieving, Guilty or ashamed, and Angry or resentful (STEADY-Content #1 has none yet).
6. Write the three missing faith writings (God feels far away; Feeling unloved or unforgiven by God; Why God allows suffering) and the "God loves you" piece for Lonely, Rejected and Insecure.

## 🐞 Errors / Bugs
_None open._ (Fixed 2026-12-02: on scene screens Pip waited off the right edge before hopping in, so phones could scroll sideways by about 19px. Cause: the `pip-in` animation holds its start position (`translate(28px, …)`) during its delay. Fix: `.scene { overflow-x: clip }`.)

## 🟡 Next Up
- **Read through + Walk through: approved (2026-12-02).** Abel approved the Read throughs and the counsellor gave the go-ahead on Maya and Pip. It stays on branch `read-and-walk` (not merged into `main`), is pushed to GitHub, and isn't deployed. Still to do from `drafts/READ-AND-WALK-PLAN.md`: a quick look at the nine extra Pip lines added after the go-ahead (§5b), phase 5 (the `/walkthroughs/` review page doesn't show the Read throughs yet; the mock-up page `drafts/read-through/` does, with the new words highlighted), counsellor sign-off on §5, and the plan's §8 questions. Built with the plan's suggested answers: Pip appears on faith only at "a little break" and the lighter ending, Read through comes first, the plain versions are replaced (still in git history), and the name is still Maya.
- **Review the two character walk-throughs** (isolated, grades) in Walk through it or on `/walkthroughs/`: Pip's jokes, Maya's "I've felt that too" lines, and the placeholder name **Maya** (one line in `js/stories-content.js`, `NAME`). Counsellor review before anything is deployed.
- **Proper character art:** the faces and figures are cut from the one reference image, so Pip always looks happy (with music notes), even when he is meant to be quiet. Real expression art (Pip quiet, Maya low or relieved) is needed before launch.
- Redeploy after any change: commits do not update the live site (see DEPLOYMENT.md). Abel says when to deploy; never deploy without asking.
- **Every topic in three formats, and the student chooses** (Abel, 2026-11-24). Each topic (the 3 team readings, and each STEADY-Content #1 writing as it's approved) is offered as:
  1. **Walk through it:** interactive, short screens, choices that branch and rejoin (what exists now).
  2. **Story:** the same topic told as a short story the student follows.
     - A character goes through the feeling, and the student taps through it, with one or two choices at most.
     - It ends on the same small step and suggested message as the walk-through.
  3. **Read it:** the written version, cut down as far as possible:
     - two or three sentences that name the feeling;
     - one small step, with the suggested words;
     - the verse, as an optional line;
     - nothing else.
  - **The choice screen:** "How would you like this?" with three equal options (no default), remembered for this visit only, since nothing is stored.
  - **Same content underneath:** all three formats share one source per topic (the writing's sentences, step, verse and message), so a change is made once and the counsellor reviews one text.
  - **Safety in every format:** the safety rules carry over unchanged: Need help now on every screen, typed text checked for crisis, and the "I don't feel safe right now" choices.
  - **Drafts to build on:** "When you feel isolated" and "When your grades aren't going well" are in `drafts/`, waiting for Abel's review. They'll be the first topics built in all three formats once approved.
- **Always offer "Something else"** (Abel, 2026-11-24). Every question that asks the student about themselves ends with "Something else", which opens a text box (checked for crisis, never stored).
  - Yes/No, Continue, Skip and the safety buttons don't need it.
  - Screens still missing it:
    - worry `w.where` (body or head) and `w.today` (can you act on it today);
    - down `d.task` and `d.howlong`;
    - faith `f.start`;
    - grades draft `g.next`;
    - the shared check-out `*.check` ("A little lighter / Still heavy"), which needs "Something in between / Something else" in all five walk-throughs.

## 🔵 Nice-to-Have / Later
- **Feelings match → stories:** after a match, offer the stories for that feeling (`SteadyStories.forFeeling(id)`), with Read through or Walk through. Not built yet.
- **Comics** (Abel, 2026-11-24): a creative, visual way to tell the same topics. A short comic of 4–6 panels per topic, following the same arc as its story (feeling, small step, reaching out).
  - **The same characters** as the interactive formats (see the next item), so comics, stories and walk-throughs feel like one world.
  - **Text alternative:** every panel has alt text, and the comic has a plain-text version, for screen readers and slow connections.
  - **Drawing:** needs an illustrator, or one fixed character sheet if AI images are used, so the characters look the same in every panel.
  - **Rules:**
    - No real student stories (repo rule).
    - The counsellor reviews each comic like the writings.
    - Hard topics (suicidal thoughts, self-harm) never appear as comic plot. The comic points to Need help now instead.
- **Characters for the interactive formats** (Abel, 2026-11-24): a main character and a side character, such as a pet, to make the conversations livelier and a little light-hearted.
  - **Main character:** a fellow student who has been through the same things, speaking as a peer rather than an expert. Give them a gender-neutral name and a simple look, so any student can see themselves in them.
  - **Side character:** a small pet who adds the lightness: a reaction, a nudge, a joke at the right moment. A **sparrow** would fit well:
    - it ties to Matthew 10:29–31 ("not one of them will fall to the ground outside your Father's care … you are worth more than many sparrows"), which suits the faith steps;
    - it works across cultures (a dog may not suit every Gulf family).
  - **Lightness has limits:**
    - The pet goes quiet on hard screens: safety, "I've felt like that too", "Still heavy", and anything about grief.
    - It never jokes about the student's feeling, only about itself or the situation.
    - The safety screens stay plain and serious.
  - **The words the student needs** (the step, the message, the verse) stay with the main character, so nothing important is lost in a joke.
  - **Chosen characters** (Abel, 2026-11-25): `drafts/characters/characters-reference.webp`: a male and a female companion (the student picks one) and Pip, a round teal-blue bird with a yellow scarf, in a hand-drawn pencil-and-watercolour style. This replaces the gender-neutral student and the brown sparrow.
    - **To decide:** names for both companions (no names with clear Muslim associations); whether Pip is still a sparrow (the reference looks like a bluebird, so the Matthew 10:29–31 sparrow link would loosen; Matthew 6:26, "Look at the birds of the air", still fits any bird).
    - **Cost:** each comic page needs two versions, one per companion.
  - **Test it:** try one walk-through with characters and the same one without, with 5 students. Ask which felt more supportive, not just which was more fun.
- Optional voice guidance or audio for Breathe.
- Add a 5-4-3-2-1 grounding tool.
- Offline support via a service worker (PWA).

## ✅ Completed
- 2026-12-02: Each story now says which Feelings match feelings it's for (`feelings` in `js/stories-content.js`, using the matcher's own ids: `main`, `also`, and the sub-topic `writings` it answers), shown as chips on the story list and on the choice screen. `SteadyStories.forFeeling(id)` lists the stories for a feeling, ready for linking Feelings match to them. Stories cover 9 of the 15 feelings; Grieving, Guilty or ashamed, Angry or resentful, Bullied and Okay have none yet (Insecure has grades only as a secondary).
- 2026-12-02: Read through and Walk through approved (Read throughs by Abel; Maya and Pip by the counsellor). `read-and-walk` (kept as its own branch, not merged into `main`) pushed to GitHub (`asaidildeniz/steady-hackdubai-2026`, branch `interactive-stories`, folder `self-care-tools/`). Not deployed.
- 2026-12-02: Nine more light Pip lines on worry, down and faith at Abel's request (listed in the plan §5b). A script confirmed he's still silent on every serious screen.
- 2026-12-02 (branch `read-and-walk`, not on `main`, not deployed): every story in Walk through it now opens on a choice: **Read through** (one branch-style page, `js/reads.js`, wording in `js/reads-content.js`, shared with the mock-up) or **Walk through with Maya and Pip**. Worry, feeling down and faith are now told by Maya and Pip; the readings' own lines are unchanged (checked by script), and Pip stays silent on the faith reading up to "a little break", on "low for weeks", on verses and on "Still heavy". New routes: `#/stories/<id>`, `/read`, `/walk`. Also fixed Pip widening the page on scene screens.
- 2026-12-02: Maya and Pip walk-throughs pushed to GitHub (`asaidildeniz/steady-hackdubai-2026`, branch `interactive-stories`, folder `self-care-tools/`, commit 2bac0da; personal email left out of the public DEPLOYMENT.md) and deployed to the old church-team site https://steady-self-care.netlify.app (deploy 6b0fd527). Checked live: 5 paths, character images load, CSP on, docs return 404. The newer steady-selfcare-demo site was not redeployed.
- 2026-11-25: "When you feel isolated" and "When your grades aren't going well" added to Walk through it as character walk-throughs with Maya (placeholder name) and Pip, using faces and figures cut from Abel's character image (`img/characters/`). Local only, not deployed.
- 2026-11-25: Abel's notes on the character walk-throughs: lines now appear one after another and the buttons come in after the last line; "scene" screens show Maya in full beside her bubbles, then Pip hops in on his branch; the pigeon joke is gone (Pip now says "Mind if I sit with you for a bit?", also in the storyboard and story drafts); "club" is now "society". The drawings' paper background is transparent.
- 2026-11-27: Bubbles open a little slower so there's time to read (gap per line 700ms + 32ms per character, up to 2.4s; was 450ms + 22ms, up to 1.6s).
- 2026-11-20 (not deployed yet): everyday sentences like "I don't think I can finish my work" no longer open the safety card. The model now has contrast training and an everyday guard.
  - 0 of the 31 test look-alikes open the safety card, and every crisis sentence still does.
- 2026-11-20: Moved the demo off the church's Netlify team (shared credits) to Abel's own account. It's live at https://steady-selfcare-demo.netlify.app, with team login protection turned off.
- 2026-11-20: "I can't…" sentences.
  - "I can't live with the guilt", "…all this hate…" and "I can't live without my mum" keep their feeling (Guilty, Bullied, Grieving) and add a gentle line to Need help now.
  - Bare limits ("I can't take it anymore", "I can't live with myself") still open the safety card.
  - The limit phrases are in the app's content.json for the counsellor to review.
- 2026-11-20: Merged the rest of `interactive-stories` (Walk through it, and the walkthroughs page) next to Feelings match.
  - Conflicts resolved: Home lists both tools; each tool has its own colour (Walk through it is sand, Feelings match is blue-grey); both scripts load.
  - The "Something else" boxes in Walk through it and Reach Out now use the stronger crisis check (exact phrases plus the model). It catches "I don't know if I could do this anymore", which the old exact-only check missed.
- 2026-11-20: The whole demo now looks like the Expo app (v3: DM Sans bundled, teal pills, white cards, a Need help now pill on every screen, and the app's Need help now and Talk to someone screens), brought over from the `interactive-stories` branch without "Walk through it". Feelings match now puts the safety card first, ranks feelings closest first, shows close ones under 80% sure, and picks the writing by sub-topic. The model was retrained with Abel's cases.
- 2026-11-20: Added 04 Feelings match, a demo of the app's on-device emotion classifier with 14 feelings. It shows the match, how sure it is, the "based on" words, the page and tool the app would open, a safety card for crisis sentences, and "Which is closest?" when it isn't sure. The model is synced from the app's `matching-classifier` branch.
- 2026-11-03: Added soft background white noise to Breathe. It is generated in the browser with no audio file, swells with each breath in, is on by default, and has a mid-session "Noise off" button.
- 2026-10-27: Deployed to Netlify at https://steady-selfcare-demo.netlify.app with security headers (strict CSP, no outbound connections). Only the public files ship; the docs stay private. Added BRIEF.md, a one-page explainer of each tool and its research basis.
- 2026-10-27: Restyled to a Swiss grid layout using the brand reference: Space Grotesk, blue/cream, sky/neon/orange accents per tool, numbered index menu, and hand-drawn SVG doodles.
- 2026-10-27: Fixed the focus outline showing on headings that receive programmatic focus. Fixed the menu time column wrapping under the number on mobile.
- 2026-10-27: Wrote the PRD, built the menu and all three tools, and set up light/dark, mobile, and reduced-motion support.
- 2026-10-27: Fixed the "All tools" link showing on the menu (the `hidden` attribute was overridden by `.btn` display).
- 2026-10-27: Fixed low contrast on the orb label in dark mode (it now uses dark text on the light orb).

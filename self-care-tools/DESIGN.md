# Design — Steady demo

**Direction (2026-11-20, Abel):** the demo matches the Expo app's v3 screens (`src/theme.ts` in the app). It replaces the Swiss style of 2026-10-27, whose palette is no longer used.

The look was brought over from the app repo's `interactive-stories` branch, which had already restyled this site, without that branch's "Walk through it" tool.

Tone: calm, warm, non-clinical. Not gamified: no streaks, scores or nagging. Light only, like the app.

## Colour tokens (`css/styles.css :root`), taken from the app's `src/theme.ts`
These follow the app. Change them there first.

| Token | Hex | Role |
|---|---|---|
| `--bg` / `--bg-low` | #F8F4EE / #DCE7E1 | Warm off-white background, with a soft sage gradient at the bottom |
| `--surface` | #FFFFFF | Cards, rows, white pill buttons |
| `--ink` | #2B3A34 | Text (deep green-grey) |
| `--muted` | #55635C | Secondary text |
| `--primary` | #3E6E6A | Teal: the one main button on a screen, always with white text |
| `--chip` / `--chip-ink` | #DCE7DE / #2F4A40 | Sage chips |
| `--breathe`, `--untangle`, `--reach` | #DCE7DE, #DCE5EF, #E6E1F3 | One soft card colour per tool, each with its own ink |
| `--walk` | #F1E6D6 | Feelings match (warm sand) |
| `--emergency` | #B23A2B | **Only** the emergency call pills and the safety card's border |

## Type
- DM Sans, bundled in `fonts/` (Open Font License), never downloaded.
- Headings are medium weight: 32px for h1, 26px for h2.
- Body text is 18/26px; notes are 15/22px.

## Components
- **Top bar:** "Steady" on Home. Elsewhere, a round white back button and the screen name, with a quiet white **Need help now** pill always at the top right.
- **Buttons:** a teal pill for the main action, white pills for the rest, and teal text links.
- **Cards and rows:** white, with 24px and 20px corners. Tool rows have a round tinted icon.
- **Feelings match:**
  - The matched feeling sits in a sand card, with a "% sure" bar and the words it was based on.
  - "It could also be" is a numbered, ranked list (closest first), shown when the match is under 80% sure.
  - The safety card has a brick-red border and leads whenever a sentence could be about suicide.
- **Read through:** a story as one page drawn as Pip's branch growing down the left (`#8A6E58` rail, sage leaf per section), with the options as small "twig" cards. Boxes: sage **Try this**, lilac **You could say** (with Copy), a folded sky-blue verse card, a pink pull quote. Safety lines get a plain white box with a thin ink border and **no colour or pictures**, and never fade in. Pip sits at the top (not on faith); Maya closes the page. Tokens are the `--rt-*` set in `css/styles.css`. Plan and reasons: `drafts/READ-AND-WALK-PLAN.md` §3.
- **Motion:** a short rise and fade in. No shadows. Touch targets are at least 56px tall for main buttons and 44px for links.

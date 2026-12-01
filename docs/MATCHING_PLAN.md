# Matching students with pastors and counsellors: plan

**Status:** draft plan for team review (2026-12-01). Nothing in this file is built yet.
**For:** whoever builds the "Talk to a pastor or counsellor" matching. Read section 1 first.

## Decided for the demo (2026-12-01)

- **Backend:** Supabase (database, helper sign-in, server functions). A teammate has used it before.
- **Helper login and calendar:** Google only. Sign in with Google, Google Calendar free/busy. Microsoft and Apple come later.
- **Qualification check:** a demo version (section 4.1). It shows the step exists; a real check comes later.
- Students still have no account.

---

## 1. Read this first: it breaks today's hard rules

The current prototype promises: no accounts, no backend, no network calls, nothing leaves the phone (build guide section 3, rules 2 to 4). Matching a student to a real person's calendar **cannot** be built without a server, helper accounts and network calls.

So this is a **version 2** feature, and it needs three things before any code is written:

1. The **team lead** agrees to change rules 2 to 4 for this one feature.
2. The **content reviewer** (counsellor) approves the safety flow in section 7.
3. Whoever answers for privacy checks the data handling against UAE data protection law. I believe the main law is the Federal Personal Data Protection Law (Federal Decree-Law No. 45 of 2021), but I'm not certain how it applies to a student project, and free zones (DIFC, ADGM) have their own rules. **Verify with a qualified person.**

The design below keeps as much of the original promise as it can:

- **Students still have no account.** Only helpers log in.
- **What a student types never leaves the phone.** The on-phone feeling classifier (branch `matching-classifier`) turns it into a category id, and only that id is sent.
- **Crisis never goes through matching.** It goes straight to Need help now, as it does today.
- The student sends the minimum needed to book: category id, preferences, the chosen time slot and one way to reach them (section 6.3).

---

## 2. The idea in one paragraph

A pastor or counsellor signs up with a separate helper login and is verified before going live. They connect their calendar and set office hours. A student taps "Talk to a pastor or counsellor" and answers 2 or 3 quick questions. Steady drops everyone who can't help (wrong expertise, wrong language, no free time, already at capacity). It scores the rest, mainly on **how soon they're free** and **how well their expertise fits**. The student sees **up to 3 people with their next free time** and picks one, or taps "First available". The slot is held, the helper confirms, and both get the details.

---

## 3. Who uses it

| Role | How they get in | What they can do |
|---|---|---|
| **Student** (18+) | No account. Age gate as today. | Ask for a match, pick a helper and time, cancel. |
| **Helper: pastor** | Helper login (section 4) | Set expertise, office hours and calendar; accept or decline requests. |
| **Helper: counsellor** (licensed) | Helper login | Same, plus the only role allowed for the "heavy" safety tier (section 7). |
| **Verifier** (church admin or the content reviewer) | Admin login | Approve or suspend helpers, check credentials, handle reports. |

Possible later role: trained **peer listener**. Leave it out of v2; it raises supervision questions the reviewer should answer first.

---

## 4. The helper login

Keep it simple: **sign in with Google or Microsoft**. That one step also gives calendar access (section 5), so the helper connects only once. As a fallback, an email magic link (no password) works with a manual calendar.

Onboarding, one screen each:

1. **Who you are:** display name, role (pastor or counsellor), church or practice, photo (optional), a short bio of up to 300 characters.
2. **What you help with:** pick from the same categories as the feeling classifier (section 6.1). Mark each one as *primary* (I'm experienced) or *secondary* (I can help).
3. **How you meet:** video, phone, in person (and where), chat.
4. **Languages.**
5. **Availability:** connect a calendar and set office hours (section 5).
6. **Limits:** maximum sessions per day and per week, buffer between sessions (default 15 min), shortest notice they'll accept (default 2 h).
7. **Agreement:** safeguarding code of conduct, "I am not an emergency service", data handling.

**Verification gate.** This mirrors the "never show an unverified number" rule. A helper is **never shown to a student** until a verifier approves them. The verifier sees credentials (licence number for counsellors, church letter for pastors) and ticks "verified" with the date. Verification lapses after 12 months (configurable) and the helper is hidden until it's renewed.

### 4.1 Demo version of the qualification check

For the demo, the check is **simulated** and labelled as such everywhere ("Demo check, not a real verification"):

1. The helper fills in a **Qualifications** step: role, licence or ordination number, issuing body, and an optional upload (any file; it isn't read).
2. Their status shows as **Pending check**, and they can't be matched yet.
3. A **Verifier** page (Supabase admin role) lists pending helpers with **Approve** and **Reject** buttons. Approving sets `verified = true`, `verified_by`, `verified_at`, `expires_at`.
4. Only then can the matcher return them (filter F1).

Seed the demo with fictional helpers only, with obviously made-up names, churches and licence numbers like `DEMO-0001`. No real people.

**Later, for real:** check the licence against the issuing authority's register (I'm not certain which UAE bodies publish one, so the team must confirm), a signed letter from the church for pastors, a background check, two verifiers for each approval, and yearly renewal.

---

## 5. Calendar availability (the first priority)

### 5.1 Where availability comes from

**Free time = office hours − calendar busy time − buffers − time already booked in Steady**, then cut by the daily and weekly caps and the minimum notice.

- **Office hours** are set in Steady (for example Mon to Thu 16:00–20:00). Without them, Steady would offer slots at 3 am just because the calendar is empty.
- **Busy time** comes from the helper's calendar. Steady reads **only free/busy**, never event titles, guests or notes. As far as I know:
  - Google Calendar has a free/busy query endpoint and a read-only free/busy scope.
  - Microsoft 365 (Graph) has a "get schedule" call that returns free/busy.
  - Apple iCloud has no simple equivalent. Use a private calendar (ICS) subscription link, or office hours only.

  **Verify the exact scopes and endpoints in the current Google and Microsoft docs before building;** these APIs change.
- **No calendar connected:** office hours only. The helper must confirm each request, so double booking is caught by a human.

### 5.2 Keeping it current

- Read free/busy for the next **14 days** when a match is requested, and cache it for 5 minutes per helper.
- Where the provider offers change notifications (webhooks), use them to refresh the cache. Otherwise a background refresh every 15 minutes is fine.
- **Always re-check free/busy for the chosen slot at booking time**, whatever the cache says.

### 5.3 Slots

- Fixed slot length, default **45 min** (set per helper: 30, 45 or 60).
- Slots start on the hour or half hour, which keeps the list short and readable.
- Store everything in UTC and show it in the student's phone time zone. Dubai is UTC+4 with no daylight saving, but helpers abroad may have it, so never hard-code an offset.

### 5.4 Writing back

When a booking is confirmed, Steady creates an event on the helper's calendar, titled "Steady session", with no student details in it. This needs a write scope. If a helper won't grant it, they add the event themselves from the confirmation email (a `.ics` attachment).

---

## 6. The matching algorithm

Two stages: **filter, then score**. Filters are yes/no and safe. Scoring only orders the people who passed. All weights and thresholds live in a config file the team can edit, like `content.json`.

### 6.1 What the student is asked

Kept to the fewest taps:

1. **What's it about?** Pre-filled from the category the student already reached (for example they came from the "Lonely" page), with "change" to correct it. If they came in cold, they pick from the list.
2. **Who would you like?** Pastor / Counsellor / Either (default *Either*).
3. **How?** Video / Phone / In person / Chat / Any (default *Any*).
4. *Optional, behind "More preferences":* language, helper gender, how soon ("today if possible" / "this week").

Expertise categories are the same ones the classifier uses, so nothing needs translating: Anxious, Under pressure, Overwhelmed, Down, Grieving, Guilty or ashamed, Angry or resentful, Lonely, Rejected or heartbroken, Insecure, Bullied, Unsure what's next, Questioning faith. Add one helper-only tag: **General support**, which matches anything that isn't in the heavy tier.

### 6.2 Stage 1: hard filters (all must pass)

| # | Filter | Why |
|---|---|---|
| F1 | Helper is **verified**, active and not suspended | Safety gate (section 4) |
| F2 | **Safety tier** allows this helper (section 7) | Heavy-tier requests go to licensed counsellors only |
| F3 | **Role** matches the student's pastor/counsellor choice | Respect the student's choice |
| F4 | **Expertise** covers the category (primary, secondary or General support) | Don't send grief to someone who has opted out of grief |
| F5 | **Meeting mode** overlaps | |
| F6 | **Language** matches, if the student picked one | |
| F7 | **Helper gender**, if the student picked one | Some students only feel safe with a specific gender |
| F8 | **In person:** helper's location is within the student's chosen area | Area is a city or district picked from a list, never GPS |
| F9 | **At least one free slot** in the student's window (default 7 days, 24 h for "today if possible") | Calendar first, as requested |
| F10 | **Under their caps** for that day and week | Protects helpers from burnout |
| F11 | **Not blocked** for this student (they reported or declined this helper earlier in this request) | |

### 6.3 Stage 2: score (0 to 1, highest first)

```
score = 0.40 × soonness
      + 0.30 × expertise
      + 0.15 × preference fit
      + 0.10 × fairness
      + 0.05 × reliability
```

| Part | How it's worked out |
|---|---|
| **soonness** | `1 − hours_until_first_free_slot / window_hours`, clipped to 0–1. Free in 2 h out of 168 h scores 0.99. |
| **expertise** | Primary = 1.0, secondary = 0.6, General support = 0.4 |
| **preference fit** | Average of the soft matches: mode the student picked first, language they listed first, "either" leaning a little towards the student's last choice. 1.0 if the student set nothing. |
| **fairness** | `1 − sessions_this_week / weekly_cap`, so the busiest helper doesn't get everyone and new helpers get a chance |
| **reliability** | Share of requests the helper confirmed in time over the last 30 days (starts at 0.8 for new helpers) |

Calendar and expertise together carry 70%, as asked. These weights are a starting guess, not research-backed numbers: tune them after watching real requests.

**Ties:** earliest slot, then fewest sessions this week, then helper id. That keeps the result predictable and testable.

**Showing results:** the top 3, each with name, role, church or practice, one line of bio, and their **next 3 free times**. A big **"First available"** button books the earliest slot among those 3. Letting the student choose gives them some control (which matters in this setting), and three options is short enough to stay simple.

### 6.4 When nobody passes

Relax filters in this order and tell the student plainly what changed:

1. Widen the window from 24 h to 7 days, then to 14 days.
2. Allow secondary expertise and General support.
3. Allow "Any" meeting mode, then "Either" role. **Ask first:** "No pastors are free this week. Would a counsellor be okay?"
4. Language and gender are **never** relaxed silently. Ask the student, or offer to wait.
5. Still nothing: "Everyone is booked right now." Show the verified helplines from `content.json` and a **"Try again later"** option. No sign-ups or waitlist notifications (no push notifications, rule 9).

The **safety-tier filter (F2) and verification (F1) are never relaxed.**

---

## 7. Safety comes before matching

This reuses what the classifier already decides on the phone:

| Classifier result | What happens |
|---|---|
| Crisis phrase, or the `suicidal` safety net | **No matching.** Opens Need help now, exactly as today. |
| "At the limit" middle tier (heavy phrases) | **Heavy tier:** licensed counsellors only, earliest slot first, and the verified helplines are shown above the results. |
| Anything else | Normal tier |

Also:

- Every results, booking and confirmation screen keeps the **Need help now** link at top right.
- Helpers see a "This is not an emergency service" line on every request, plus a one-tap way to share the verified helplines with the student.
- If a helper is worried during a session, they follow their own safeguarding duty. Steady gives them the verified local numbers; it does not try to handle it.
- **Reporting:** the student can report a helper from the confirmation screen. The report goes to the verifier and the helper is paused until it's reviewed.
- Pastors are labelled clearly as pastors, not counsellors. The student should always know what kind of help they're getting.

The content reviewer must approve this whole section.

---

## 8. Booking flow

1. The student picks a slot. The server **holds** it for 10 minutes (a database lock, so two students can't book the same slot).
2. The server re-checks the helper's free/busy for that slot (section 5.2). If it's taken, the student is shown the next best slot.
3. The student gives **one way to be reached**: a first name or nickname, plus email or phone. That's all. It's deleted 7 days after the session.
4. The helper is notified by email with Accept and Decline. **They have 2 hours to answer** (or half the time left before the slot, whichever is shorter). Helpers can turn on auto-accept.
5. **Accepted:** calendar event created (section 5.4). The student sees a confirmation screen with an "Add to my calendar" file and the video link, address or phone arrangement.
6. **Declined or no answer:** rerun the match without that helper (F11) and offer the student the new top 3. Count it in the helper's reliability.
7. **Cancellations:** either side, at any time, one tap. A helper who cancels late triggers an automatic re-match offer. Students are never penalised for cancelling or not showing up.

How does the student find out the helper accepted, without push notifications? By email or SMS to the contact they gave, and on the same screen if the app is still open. Whether that counts as a "notification" under rule 9 is **an open decision** (section 12).

---

## 9. Use cases checked against the design

| Situation | What the design does |
|---|---|
| Exam tomorrow, wants someone today | "Today if possible" → 24 h window, soonness dominates |
| Faith questions, wants a pastor | Role filter = pastor, "Questioning faith" expertise |
| Grieving a parent | Grieving expertise; if typed in the heavy tier → counsellors only |
| Bullied, scared of meeting in person | Mode = Video or Chat |
| Only comfortable with a woman | Gender filter, never relaxed silently |
| Speaks Arabic first | Language filter |
| Typed something suicidal | Never reaches matching → Need help now |
| Every helper booked | Section 6.4: relax step by step, then helplines and "Try again later" |
| Same pastor gets everyone | Fairness score and weekly caps |
| Brand-new helper, no history | Starts at reliability 0.8, fairness boost |
| Helper's calendar is out of date | Re-check at booking, and the helper must confirm |
| Helper doesn't answer | 2 h timeout, automatic re-match |
| Two students click the same slot | 10-minute hold with a lock; the second student sees the next slot |
| Helper on holiday | Calendar shows busy, or the helper pauses themselves in settings |
| Helper is abroad, different time zone | UTC storage, local display |
| Student wants the same person again | Not possible in v2 without storing a helper id on the phone, which today's rules forbid. The email confirmation includes a "book again" link instead. Open decision. |
| Student knows the helper from church (conflict) | A "Not this person" button on each card removes them (F11) |
| Helper behaves badly | Report → helper paused → verifier reviews |
| Under 18 | Blocked by the age gate before any of this |

---

## 10. Data the server keeps

Keep it to this list and nothing more.

**Helper:** id, display name, role, church/practice, bio, photo, expertise (category + level), modes, languages, gender (optional, only if they choose to give it), area (for in-person), office hours, slot length, buffer, caps, minimum notice, calendar connection token (encrypted), verified (yes/no, by whom, date, expiry), status, reliability count.

**Booking:** id, helper id, slot start and end (UTC), mode, category id, safety tier, student contact (first name + email or phone), status, created/confirmed/cancelled timestamps. The contact is deleted 7 days after the slot; the rest is anonymised after 90 days and kept only for counts.

**Never stored on the server:** what the student typed, mood answers, age answer, device ids, location coordinates, calendar event details.

**On the phone:** still only `steady.welcomeSeen`. While a booking request is open, the booking id lives in memory only.

---

## 11. Building it

**Stack (decided 2026-12-01):**

- **Supabase:** Postgres tables (section 10), Google sign-in for helpers, Row Level Security so a helper only sees their own bookings, and an Edge Function for matching and booking. The Google Calendar token is stored on the server only, never in the student app. Adding the Supabase client library to the app is a new dependency, approved by the developer for this feature.
- **Google only for the demo:** Google sign-in asks for the calendar free/busy (read) and event-creation scopes in one consent screen. Check the exact scope names in Google's current docs.
- A server function for matching and booking, so the scoring and locking never run on the phone.
- A small web page for helpers and verifiers. Helpers are more likely to manage calendars on a laptop, and it keeps helper screens out of the student app.

**Phases** (stop for review after each, like the other phases):

1. **Rules and data:** rule change approved, tables, helper sign-up, verifier approval. Office hours only, no calendar yet.
2. **Matching:** filters and scoring as a pure function, with tests first (below). Student screens in the app; the "First available" path.
3. **Calendars:** Google and Microsoft free/busy, re-check at booking, write-back.
4. **Booking life cycle:** hold, confirm/decline, timeout, re-match, cancellation, deletion jobs.
5. **Safety review:** the content reviewer walks through every use case in section 9 on a phone.

**Tests to write first** (red, then green). These are the places where a mistake hurts:

- An unverified or expired helper is never returned.
- The heavy tier returns only licensed counsellors; crisis input never reaches the matcher.
- Language and gender filters are never relaxed without the student's say-so.
- A helper with no free slot in the window is never returned.
- Two bookings for the same slot can't both succeed.
- Same inputs always give the same order (ties included).
- The student's typed text is never part of the request sent to the server.

Write matching as one pure function: `match(request, helpers, freeSlots, now, config) → ranked list`. It's then easy to test without a server or a calendar.

---

## 12. Open decisions

| Decision | Suggested default | Who decides |
|---|---|---|
| Allow a backend and helper accounts at all (rules 2 to 4) | Yes, for this feature only | Team lead |
| Is an email/SMS confirmation a "notification" under rule 9? | Allowed, because the student asked for it, one message per booking | Team lead, reviewer |
| Remember the last helper on the phone for re-booking | No; use the "book again" email link | Team lead |
| Pastors in the heavy tier | No, licensed counsellors only | Reviewer |
| Peer listeners | Not in v2 | Reviewer |
| Score weights | As in section 6.3 | Team, after a trial |
| How long to keep student contact details | 7 days after the session | Privacy check (section 1) |

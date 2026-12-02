/* Walk through it — team readings as short branching steps (worry, feeling down, faith or doubt, feeling isolated, grades),
   told by a companion (Maya) and Pip (lines given as [speaker, text]).
   Each story opens on a choice: Read through (one page, js/reads.js) or Walk through (the steps here).
   Routes: #/stories (list), #/stories/<id> (choice), #/stories/<id>/read, #/stories/<id>/walk.
   The wording lives in js/stories-content.js. Everything is held in memory only: nothing is stored or sent,
   and a reload starts fresh. */
(function () {
  "use strict";
  const { esc, copy } = Steady;
  const { STORIES, CAST, isCrisis } = window.SteadyStories;

  const intro = {
    worry: "When your mind keeps going round",
    down: "When everything takes more effort",
    faith: "When God feels distant",
    lonely: "When you feel alone, even around people",
    grades: "When a result knocks you"
  };
  // The feelings a story is for, named as Feelings match names them (labels from js/emotion-data.js).
  function feelingNames(id) {
    const cats = (window.SteadyEmotionData && window.SteadyEmotionData.classifier.categories) || [];
    const f = STORIES[id].feelings;
    return f.main.concat(f.also).map(k => (cats.find(c => c.id === k) || { label: k }).label);
  }
  const feelingChips = id => `<span class="feel-chips"><span class="visually-hidden">For feeling: </span>${feelingNames(id).map(n => `<i>${esc(n)}</i>`).join("")}</span>`;

  // Hand-offs open the real tools on this site.
  const TOOLS = {
    breathe: { name: "Breathe", route: "breathe" },
    untangle: { name: "Untangle", route: "untangle" },
    reach: { name: "Reach Out", route: "reach-out" },
    talk: { name: "Talk to someone", route: "talk" } // the trusted people straight away, not through Reach Out
  };
  const HANDOFF = /^@(untangle|reach|breathe|talk):(.+)$/;

  let root, timers = [];
  // Kept across a hand-off to another tool so the person can pick up where they were. Memory only.
  let s = null, resume = null; // resume: { state, auto } — auto when they left for another tool or for help

  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const story = () => STORIES[s.story];
  const isHelp = to => to === "@help";

  function focusHeading() {
    const h = root.querySelector("h2");
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }

  function startStory(id) {
    s = { story: id, cur: STORIES[id].start, history: [], typed: "", draft: "" };
    render();
  }

  function go(id) {
    clearTimers();
    s.history.push(s.cur);
    s.cur = id;
    render();
  }

  // Changes the route, or redraws straight away when the route is already showing.
  function nav(hash, draw) { if (location.hash === hash) draw(); else location.hash = hash; }

  function back() {
    clearTimers();
    if (s.history.length) { s.cur = s.history.pop(); render(); }
    else { const id = s.story; s = null; nav("#/stories/" + id, () => renderChoice(id)); }
  }

  function follow(to) {
    if (to === "@home") return leave();
    if (isHelp(to)) { location.hash = "#/need-help"; return; } // the shared Need help now screen
    const m = to.match(HANDOFF);
    if (m) {
      clearTimers();
      if (m[2] === "@home") s = null; else { s.history.push(s.cur); s.cur = m[2]; } // come back to the next step
      location.hash = "#/" + TOOLS[m[1]].route;
      return;
    }
    go(to);
  }

  function leave() { s = null; resume = null; location.hash = "#/"; }

  function renderChooser() {
    clearTimers();
    s = null;
    root.innerHTML = `
      <section class="view panel">
        <span class="tag">Walk through it</span>
        <h2>Which feels closest right now?</h2>
        <p class="muted">A few short steps at a time. What you choose shapes the next step, and you can stop whenever you like.</p>
        <div class="choice-group">
          ${Object.entries(STORIES).map(([id, st]) => `
            <button class="choice" data-story="${id}"><strong>${esc(st.title)}</strong><span>${esc(intro[id])}</span>${feelingChips(id)}</button>`).join("")}
        </div>
        <p class="small muted" style="margin-top:22px">Each one can be read on one page, or walked through step by step with ${esc(CAST.companion.name)} and Pip. Draft wording, not yet reviewed. Nothing you type is saved or sent anywhere.</p>
        <div class="btn-row"><a class="btn btn-link" href="#/">← All tools</a></div>
      </section>`;
    root.querySelectorAll("[data-story]").forEach(b => b.onclick = () => { location.hash = "#/stories/" + b.dataset.story; });
    focusHeading();
  }

  // Read through or Walk through: two equal cards, neither is the default (plan §1).
  function renderChoice(id) {
    clearTimers();
    s = null;
    const c = CAST.companion, p = CAST.pip;
    root.innerHTML = `
      <section class="view panel">
        <span class="tag">Walk through it</span>
        <h2>${esc(STORIES[id].title)}</h2>
        <p class="small muted feel-for">For when you feel: ${esc(feelingNames(id).join(", "))}</p>
        <p class="muted">How would you like to go through it?</p>
        <div class="rt-choices">
          <a class="rt-choice" href="#/stories/${id}/read">
            <span class="rt-art rt-art-read"><img src="${p.full}" alt=""></span>
            <strong>Read through</strong><span>The whole thing on one page, at your own pace.</span>
            <em>About ${window.SteadyReadView.minutes(id)} min · no typing</em>
          </a>
          <a class="rt-choice" href="#/stories/${id}/walk">
            <span class="rt-art"><img src="${c.full}" alt=""><img class="rt-art-pip" src="${p.full}" alt=""></span>
            <strong>Walk through with ${esc(c.name)} and ${esc(p.name)}</strong><span>One step at a time. Your choices shape the next step.</span>
            <em>3–5 min</em>
          </a>
        </div>
        <div class="btn-row"><a class="btn btn-link" href="#/stories">← All stories</a></div>
      </section>`;
    focusHeading();
  }

  function renderResume() {
    root.innerHTML = `
      <section class="view panel">
        <span class="tag">${esc(STORIES[resume.state.story].title)}</span>
        <h2>Welcome back.</h2>
        <p class="muted">Would you like to carry on where you left off?</p>
        <div class="btn-row">
          <button class="btn" id="carry">Carry on</button>
          <button class="btn btn-link" id="fresh">Choose again</button>
        </div>
      </section>`;
    root.querySelector("#carry").onclick = () => { s = resume.state; resume = null; render(); };
    root.querySelector("#fresh").onclick = () => { const id = resume.state.story; resume = null; nav("#/stories/" + id, () => renderChoice(id)); };
    focusHeading();
  }

  function head(beat) {
    const st = story(), i = st.beats.indexOf(beat);
    const step = i >= 0 ? `<span class="step-count">Step ${i + 1} of ${st.beats.length}</span>` : "";
    const dots = i >= 0 ? `<div class="dots" aria-hidden="true">${st.beats.map((_, j) => `<i class="${j <= i ? "on" : ""}"></i>`).join("")}</div>` : "";
    return `
      <span class="tag">${esc(st.title)}</span>
      <div class="story-progress">${dots}${step}</div>`;
  }

  // The first line is the heading when it is short; long reading sentences stay body text, a little larger.
  function lines(say) {
    const [first, ...rest] = say;
    const top = first.length <= 80 ? `<h2>${esc(first)}</h2>` : `<h2 class="visually-hidden">${esc(story().title)}</h2><p class="story-lead">${esc(first)}</p>`;
    return top + rest.map(t => `<p class="story-text">${esc(t)}</p>`).join("");
  }

  // On the character paths every line is [speaker, text]. Lines appear one after another, paced by their length,
  // and the choices come in after the last one. Returns the html and when the last line has appeared (ms).
  // A `scene` screen shows Maya in full beside her bubbles, then Pip hops in on his branch for his lines.
  function talk(say, scene) {
    // In a scene each speaker has one row, so lines are grouped by speaker (in order of first appearance) and timed in that order.
    const order = [...new Set(say.map(l => l[0]))];
    const seq = scene ? order.flatMap(w => say.filter(l => l[0] === w)) : say;
    let at = 150;
    const timed = seq.map(([who, t]) => { const d = at; at += 700 + Math.min(t.length * 32, 2400); return { who, t, d }; });
    const bubble = l => `<p class="talk-bubble talk-in" style="animation-delay:${l.d}ms"><span class="talk-name">${esc(CAST[l.who].name)}</span>${esc(l.t)}</p>`;
    const title = `<h2 class="visually-hidden">${esc(story().title)}</h2>`;
    let html;
    if (scene) {
      html = `<div class="scene">${order.map(who => {
        const mine = timed.filter(l => l.who === who), c = CAST[who];
        const img = `<img class="scene-figure ${who === "pip" ? "pip-in" : "talk-in"}" style="animation-delay:${Math.max(mine[0].d - 150, 0)}ms" src="${c.full}" alt="${esc(c.alt)}">`;
        const bubbles = `<div class="scene-bubbles">${mine.map(bubble).join("")}</div>`;
        return `<div class="scene-row scene-${who}">${who === "pip" ? bubbles + img : img + bubbles}</div>`;
      }).join("")}</div>`;
    } else {
      html = `<div class="talk-list">${timed.map(l => `<div class="talk talk-${l.who} talk-in" style="animation-delay:${l.d}ms"><img class="talk-face" src="${CAST[l.who].face}" alt="" width="48" height="48">${bubble({ ...l, d: 0 }).replace(" talk-in", "").replace(' style="animation-delay:0ms"', "")}</div>`).join("")}</div>`;
    }
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    return { html: title + html, done: reduce ? 0 : at };
  }

  function footer() {
    return `
      <div class="btn-row spread">
        <button class="btn btn-link" id="back">← Back a step</button>
        <button class="btn btn-link" id="leave">All tools</button>
      </div>`;
  }

  function wire() {
    root.querySelector("#back").onclick = back;
    root.querySelector("#leave").onclick = leave;
    focusHeading();
  }

  function render() {
    clearTimers();
    const n = story().nodes[s.cur];
    let body = "";
    if (n.verse) body += `<p class="hint"><strong>${esc(n.verse.ref)}</strong>${n.verse.quote ? `<br>“${esc(n.verse.quote)}”` : ""}</p>`;
    if (n.echo && s.typed) body += `<p class="hint">You wrote: “${esc(s.typed)}”</p>`;
    const chat = Array.isArray(n.say[0]) ? talk(n.say, n.scene) : null;
    body += chat ? chat.html : lines(n.say);
    const lead = body; body = ""; // what follows the lines waits for them on the character paths

    let actions = "";
    if (n.copy) {
      body += `
        <div class="message-card">
          <label class="visually-hidden" for="story-msg">Message you could send</label>
          <textarea id="story-msg">${esc(n.copy)}</textarea>
        </div>
        <div class="btn-row" style="margin-top:12px">
          <a class="btn" href="sms:?&body=${encodeURIComponent(n.copy)}" id="sms">Open Messages</a>
          <button class="btn btn-ghost" id="copy">Copy message</button>
        </div>`;
    }
    if (n.breathe) {
      body += `<div class="story-breath" aria-live="polite"><div class="story-orb" id="orb"></div><p class="story-phase" id="phase">Get ready</p></div>`;
      actions = `<div class="btn-row"><button class="btn btn-ghost" id="skip">Skip</button></div>`;
    } else if (n.input) {
      body += `
        <div class="message-card">
          <label class="visually-hidden" for="story-input">${esc(n.input.placeholder)}</label>
          <textarea id="story-input" placeholder="${esc(n.input.placeholder)}">${esc(s.draft)}</textarea>
        </div>
        <p class="small muted">Nothing you type is saved or sent anywhere. It's gone when you close this.</p>`;
      actions = `<div class="btn-row"><button class="btn" id="next">Next</button>${n.input.optional ? `<button class="btn btn-link" id="skip">Skip</button>` : ""}</div>`;
    } else {
      const list = n.choices || n.end || (n.next ? [["Continue", n.next]] : []);
      const single = list.length === 1;
      actions = single
        ? `<div class="btn-row"><button class="btn" data-to="${esc(list[0][1])}">${esc(list[0][0])}</button></div>`
        : `<div class="choice-group">${list.map(([label, to]) => {
            const t = to.match(HANDOFF);
            const text = to === "@home" ? "All tools" : label;
            return t
              ? `<button class="choice tool-choice tc-${t[1]}" data-to="${esc(to)}"><strong>${esc(text)}</strong><span class="start">${t[1] === "talk" ? "Call or message" : "Start"}</span></button>`
              : `<button class="choice" data-to="${esc(to)}"><strong>${esc(text)}</strong></button>`;
          }).join("")}</div>`;
    }

    const after = chat ? `<div class="talk-after" style="animation-delay:${chat.done}ms">${body}${actions}</div>` : body + actions;
    root.innerHTML = `<section class="view panel">${head(n.beat)}${lead}${after}${footer()}</section>`;
    root.querySelectorAll("[data-to]").forEach(b => b.onclick = () => follow(b.dataset.to));

    const c = root.querySelector("#copy");
    if (c) c.onclick = () => copy(root.querySelector("#story-msg").value);
    const sms = root.querySelector("#sms"), msgBox = root.querySelector("#story-msg");
    if (sms) msgBox.oninput = () => { sms.href = "sms:?&body=" + encodeURIComponent(msgBox.value); };

    if (n.breathe) {
      const orb = root.querySelector("#orb"), phase = root.querySelector("#phase");
      let i = 0;
      const cycle = () => {
        if (i >= n.breathe) { phase.textContent = "Done"; timers.push(setTimeout(() => go(n.next), 900)); return; }
        i++; orb.className = "story-orb in"; phase.textContent = `Breathe in · ${i} of ${n.breathe}`;
        timers.push(setTimeout(() => { orb.className = "story-orb out"; phase.textContent = "Breathe out"; }, 4000));
        timers.push(setTimeout(cycle, 10000));
      };
      timers.push(setTimeout(cycle, 800 + (chat ? chat.done : 0)));
      root.querySelector("#skip").onclick = () => go(n.next);
    }

    if (n.input) {
      const ta = root.querySelector("#story-input");
      ta.oninput = () => { s.draft = ta.value; };
      root.querySelector("#next").onclick = () => {
        const v = ta.value.trim();
        s.draft = "";
        // The stronger check when Feelings match is loaded: the exact phrases plus the model's safety net.
        if (v && (Steady.emotion ? Steady.emotion.understand(v).kind === "crisis" : isCrisis(v))) { location.hash = "#/need-help"; return; }
        if (v) s.typed = v;
        go(n.input.to);
      };
      const sk = root.querySelector("#skip");
      if (sk) sk.onclick = () => { s.draft = ""; go(n.input.to); };
    }
    wire();
  }

  Steady.register("stories", {
    theme: "stories",
    mount(el, sub) {
      root = el;
      const [id, mode] = sub || [];
      if (id && STORIES[id]) {
        if (mode === "read") { s = null; resume = null; if (window.SteadyReadView.render(root, id)) return; }
        if (mode === "walk") {
          if (resume && resume.state.story === id) {
            if (resume.auto) { s = resume.state; resume = null; return render(); } // back from another tool or help
            return renderResume();
          }
          resume = null;
          return startStory(id);
        }
        resume = null;
        return renderChoice(id);
      }
      if (resume && resume.auto) { s = resume.state; resume = null; render(); }
      else if (resume) renderResume();
      else renderChooser();
    },
    // Leaving mid-way keeps the place in memory: straight back after another tool or help, a "Carry on?" after Home.
    unmount(next) { clearTimers(); resume = s ? { state: s, auto: next !== "" } : null; }
  });
})();

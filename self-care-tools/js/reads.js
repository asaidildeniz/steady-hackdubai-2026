/* Read through: one story as a calm article page, drawn as a branch growing down the page (DESIGN.md, "Read through").
   The wording lives in js/reads-content.js. Opened from Walk through it at #/stories/<id>/read (js/stories.js).
   Nothing is stored or sent. */
(function () {
  "use strict";
  const { esc, copy } = Steady;
  const { STORIES } = window.SteadyReads;
  const { CAST } = window.SteadyStories;

  // [[ ]] marks new words for the counsellor's review copy (drafts/read-through/); on the site they read as plain text.
  const txt = s => esc(String(s).replace(/\[\[|\]\]/g, ""));
  // Buttons in the wording, by label, go to the real screens on this site.
  const LINKS = { "Talk to someone": "#/talk", "I don't feel safe right now": "#/need-help", "Open Untangle": "#/untangle" };
  const LEAF = '<svg class="rt-leaf" viewBox="0 0 26 26" aria-hidden="true"><path d="M4 22C4 11 11 4 22 4C22 15 15 22 4 22Z" fill="#C9D9C3" stroke="#3A2E28" stroke-width="1.2"/><path d="M5 21L15 11" stroke="#3A2E28" stroke-width="1.2" stroke-linecap="round"/></svg>';
  const BRANCH = '<svg viewBox="0 0 120 40" aria-hidden="true"><path d="M2 30C30 26 60 30 118 22" stroke="#8A6E58" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M70 28C74 18 84 14 94 14C90 24 82 28 70 28Z" fill="#C9D9C3" stroke="#3A2E28"/><path d="M30 28C30 36 38 39 46 38C44 31 38 28 30 28Z" fill="#C9D9C3" stroke="#3A2E28"/></svg>';

  const link = (label, i) => `<a class="btn${i ? " btn-ghost" : ""}" href="${LINKS[label] || "#/"}">${esc(label)}</a>`;
  const links = list => `<div class="rt-btns">${list.map(link).join("")}</div>`;

  function block(b) {
    if (typeof b === "string") return `<p>${txt(b)}</p>`;
    if (b.ask) return `<p class="rt-ask">${txt(b.ask)}</p>`;
    if (b.twigs) return `<ul class="rt-twigs">${b.twigs.map(([l, t, go]) =>
      `<li class="rt-twig"><b>${txt(l)}</b><p>${txt(t)}</p>${go ? `<a class="rt-go" href="${LINKS[go] || "#/"}">${esc(go)} →</a>` : ""}</li>`).join("")}</ul>`;
    if (b.try) {
      const t = b.try;
      return `<div class="rt-box rt-try"><p class="rt-label">${LEAF.replace('class="rt-leaf"', 'width="18" height="18"')} ${txt(t.label)}</p>` +
        (t.list ? `<ul>${t.list.map(i => `<li>${txt(i)}</li>`).join("")}</ul>` : "") +
        (t.breathe ? '<div class="rt-breath"><div class="rt-dot" aria-hidden="true"></div><span>In as it grows, out as it shrinks.</span></div>' : "") +
        (t.lines || []).map(l => `<p>${txt(l)}</p>`).join("") + "</div>";
    }
    if (b.say) return `<div class="rt-box rt-say"><p class="rt-label">You could say</p>${b.say.before ? `<p>${txt(b.say.before)}</p>` : ""}` +
      `<blockquote>“${esc(b.say.msg)}”</blockquote><button type="button" class="btn" data-copy="${esc(b.say.msg)}">Copy message</button></div>`;
    if (b.verse) {
      const v = b.verse;
      const inner = (v.quote ? `<blockquote>“${esc(v.quote)}”</blockquote>` : "") + (v.ref ? `<cite>${esc(v.ref)}</cite>` : "") +
        (v.lines || []).map(l => `<p>${txt(l)}</p>`).join("");
      if (v.always) return `<div class="rt-box rt-verse rt-open">${inner}</div>`;
      return `<details class="rt-box rt-verse"><summary>${txt(v.label)}</summary><div class="rt-inner">${inner}</div></details>`;
    }
    if (b.pull) return `<p class="rt-pull">${txt(b.pull)}</p>`;
    // Safety lines: plain box, no colour or pictures (plan §3).
    if (b.safe) return `<div class="rt-box rt-safe"><p class="rt-label">${txt(b.safe.label)}</p>${b.safe.lines.map(l => `<p>${txt(l)}</p>`).join("")}${links(b.safe.btns)}</div>`;
    if (b.pip) return `<div class="rt-pip-aside"><img src="${CAST.pip.face}" alt="" width="44" height="44"><span><b>${esc(CAST.pip.name)}:</b> ${txt(b.pip)}</span></div>`;
    if (b.btns) return links(b.btns);
    return "";
  }

  function page(s) {
    const perch = s.pip
      ? `<div class="rt-perch"><img src="${CAST.pip.full}" alt="${esc(CAST.pip.alt)}"><p class="rt-pip-say"><b>${esc(CAST.pip.name)}</b>${txt(s.pip)}</p></div>`
      : `<div class="rt-perch rt-empty">${BRANCH}</div>`; // faith: Pip stays out of the opening (plan §4)
    return `<article class="rt view" aria-labelledby="rt-title">
      <div class="rt-head">${perch}
        <span class="tag">${esc(s.kicker)}</span>
        <h2 class="rt-title" id="rt-title">${esc(s.title)}</h2>
        ${s.lede.map(l => `<p class="rt-lede">${txt(l)}</p>`).join("")}
      </div>
      <div class="rt-branch">
        ${s.secs.map(sec => `<section class="rt-sec">${LEAF}<h3>${txt(sec.h)}</h3>${sec.blocks.map(block).join("")}</section>`).join("")}
      </div>
      <div class="rt-end">
        <img src="${CAST.companion.face}" alt="" width="56" height="56">
        <div class="rt-bubble"><b>${esc(CAST.companion.name)}</b>${s.end.map(l => `<p>${txt(l)}</p>`).join("")}</div>
      </div>
      <div class="btn-row">
        <a class="btn" href="#/stories/${s.id}/walk">Walk through it instead</a>
        <a class="btn btn-link" href="#/stories">← All stories</a>
      </div>
    </article>`;
  }

  // Sections fade in as they scroll into view; with reduced motion everything shows at once.
  // A section holding safety lines is never hidden, even for a moment.
  function reveal(root) {
    if (!("IntersectionObserver" in window) || Steady.prefersReducedMotion()) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.remove("rt-pending"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    root.querySelectorAll(".rt-sec").forEach((el, i) => {
      if (i > 0 && !el.querySelector(".rt-safe")) { el.classList.add("rt-pending"); io.observe(el); }
    });
  }

  function render(root, id) {
    const s = STORIES.find(x => x.id === id);
    if (!s) return false;
    root.innerHTML = page(s);
    root.querySelectorAll("[data-copy]").forEach(b => b.onclick = () => copy(b.dataset.copy));
    reveal(root);
    const h = root.querySelector("h2");
    h.tabIndex = -1; h.focus({ preventScroll: true });
    return true;
  }

  // Minutes for the choice screen, taken from the page's own label ("Read through · about 2 min").
  const minutes = id => { const s = STORIES.find(x => x.id === id); const m = s && s.kicker.match(/about (\d+) min/); return m ? m[1] : "2"; };

  window.SteadyReadView = { render, minutes };
})();

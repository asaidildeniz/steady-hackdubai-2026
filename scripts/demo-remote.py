#!/usr/bin/env python3
"""YOUiKI demo remote: one button per demo scene, for presenting from this Mac.

Each button runs scripts/demo.sh, which taps and types on the phone over USB (adb).
Runs only on this Mac (127.0.0.1); nothing is sent anywhere. Python's standard library only.
Start it with:  python3 scripts/demo-remote.py   (or double-click "scripts/YOUiKI Demo.command")
"""
import html
import os
import json
import subprocess
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

HERE = Path(__file__).resolve().parent
DEMO = HERE / "demo.sh"
PORT = 8765
busy = threading.Lock()  # one scene at a time, so two taps never fight on the phone

# The whole demo in order, as in the script (slide 8): press Next, or the step's number.
FLOW = [
    ("Home", ["home"], "Check in"),
    ("Exam worry", ["exam"], "types it, Find what helps"),
    ("Breathe", ["breathe"], "breathe with the fish"),
    ("Worry story", ["story", "worry", "walk"], "Maya & Pip, walk through"),
    ("Let's start", ["story-start"], "in the story"),
    ("Studies or exams", ["story-exams"], "in the story"),
    ("Find someone", ["helpers"], "pastors and counsellors"),
    ("Find people", ["find-people"], "picks Anxious, shows times"),
    ("Call a pastor", ["call"], "opens the phone's dialer"),
    ("Need help now", ["needhelp"], "optional; never dials in demo"),
]

# (section, [(button label, demo.sh arguments, small hint)])
SCENES = [
    ("Start", [
        ("Home", ["home"], "Check in"),
        ("Stories list", ["stories"], "all five"),
    ]),
    ("Say how you feel", [
        ("Exam worry", ["exam"], "I have an exam tomorrow…"),
        ("Lonely", ["lonely"], "I feel lonely…"),
        ("Far from God", ["faith"], "I feel far from God…"),
        ("Homesick", ["homesick"], "I miss my family…"),
        ("Too many deadlines", ["overwhelmed"], "I can't keep up…"),
        ("Good day", ["grateful"], "I feel grateful"),
    ]),
    ("Stories", [
        (f"{name} · {mode}", ["story", sid, mode], "")
        for sid, name in [("worry", "Worry"), ("down", "Down"), ("faith", "Faith"), ("lonely", "Lonely"), ("grades", "Grades")]
        for mode in ("read", "walk")
    ]),
    ("Tools", [
        ("Breathe", ["breathe"], "short in demo"),
        ("Untangle", ["untangle"], ""),
        ("Find someone", ["helpers"], "pastors and counsellors"),
        ("Talk to someone", ["talk"], ""),
    ]),
    ("Safety", [
        ("I don't feel safe", ["unsafe"], "taps the link on Home"),
        ("Crisis words", ["crisis"], "typed: opens Need help now"),
        ("Need help now", ["needhelp"], "never dials in demo"),
    ]),
]
ALLOWED = {tuple(args) for _, items in SCENES for _, args, _ in items} | {tuple(args) for _, args, _ in FLOW}

PAGE = """<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>YOUiKI demo remote</title>
<style>
:root{--bg:#F8F4EE;--card:#fff;--ink:#2B3A34;--muted:#55635C;--teal:#005C5C;--line:#E2DED6;--chip:#DCE7DE;--warn:#B23A2B}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.4 -apple-system,system-ui,sans-serif}
main{max-width:880px;margin:0 auto;padding:20px 16px 120px}
h1{font-size:24px;margin:0}h2{font-size:15px;color:var(--muted);margin:22px 0 8px;font-weight:600;text-transform:uppercase;letter-spacing:.04em}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
#phone{font-size:14px;padding:6px 12px;border-radius:999px;background:var(--chip)}#phone.off{background:#F3D9D4;color:var(--warn)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}
button{font:inherit;text-align:left;border:1px solid var(--line);background:var(--card);border-radius:16px;padding:12px 14px;min-height:64px;cursor:pointer;color:var(--ink)}
button b{display:block;font-weight:600}button small{color:var(--muted)}
button:hover{border-color:var(--teal)}button:disabled{opacity:.5;cursor:wait}
.say{display:flex;gap:10px;margin-top:8px}.say input{flex:1;font:inherit;padding:12px 14px;border-radius:16px;border:1px solid var(--line)}
.say button{min-height:auto;background:var(--teal);color:#fff;border:0;text-align:center}
.flow{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.flow button{position:relative;padding-left:52px}.flow button i{position:absolute;left:12px;top:50%;transform:translateY(-50%);width:30px;height:30px;border-radius:50%;background:var(--chip);font-style:normal;font-weight:700;display:grid;place-items:center}
.flow button.done{opacity:.6}.flow button.cur{border:2px solid var(--teal)}.flow button.cur i{background:#FFCC00}
.next{display:flex;gap:10px;align-items:center;margin-bottom:12px;flex-wrap:wrap}
.next #nextBtn{flex:1;min-width:260px;background:var(--teal);color:#fff;border:0;font-size:22px;text-align:center;min-height:76px}
.next .small{min-height:76px;text-align:center}
.keys{color:var(--muted);font-size:14px;margin:6px 0 0}
#status{position:fixed;left:0;right:0;bottom:0;background:var(--ink);color:var(--bg);padding:12px 16px;font-size:14px;white-space:pre-wrap;max-height:30vh;overflow:auto}
</style></head><body><main>
<div class="top"><h1>YOUiKI demo remote</h1><span id="phone">Checking the phone…</span></div>
<h2>Demo flow</h2>
<div class="next"><button class="small" onclick="back()" title="Back one step (no tap on the phone)">◀ Back</button><button id="nextBtn" onclick="next()">Start: 1 · Home</button><button class="small" onclick="restart()">Restart</button></div>
<div class="flow">__FLOW__</div>
<p class="keys">Keys: Space or → runs the next step · ← goes back a step · 1–9 and 0 (for 10) run that step.</p>
<h2>Type your own</h2>
<form class="say" onsubmit="say(event)"><input id="text" placeholder="Type a sentence for Check in…" maxlength="200" autocomplete="off"><button>Send to phone</button></form>
__SECTIONS__
</main><div id="status">Ready. Each button runs one scene on the phone.</div>
<script>
const status = document.getElementById('status');
async function run(args, label){
  let ok = false;
  document.querySelectorAll('button').forEach(b=>b.disabled=true);
  status.textContent = 'Running: ' + label + ' …';
  try{
    const r = await fetch('/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({args})});
    const j = await r.json();
    status.textContent = (j.ok ? 'Done: ' : 'Didn\\'t work: ') + label + (j.output ? '\\n' + j.output : '');
    ok = j.ok;
  }catch(e){ status.textContent = 'The remote stopped. Start it again.'; }
  document.querySelectorAll('button').forEach(b=>b.disabled=false);
  phone();
  return ok;
}
const FLOW = __FLOWJSON__;
let step = 0;
function draw(){
  document.querySelectorAll('.flow button').forEach((b,i)=>{ b.classList.toggle('done', i<step); b.classList.toggle('cur', i===step); });
  const n = document.getElementById('nextBtn');
  n.textContent = step < FLOW.length ? (step ? 'Next: ' : 'Start: ') + (step+1) + ' · ' + FLOW[step][0] : 'Done. Restart for another run';
}
async function go(i){
  if (i<0 || i>=FLOW.length || document.getElementById('nextBtn').disabled) return;
  step = i; draw();
  const ok = await run(FLOW[i][1], (i+1) + ' · ' + FLOW[i][0]);
  if (ok) step = i+1;
  draw();
}
function next(){ go(step); }
function back(){ if (step>0){ step--; draw(); } }
function restart(){ step = 0; draw(); }
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === ' ' || e.key === 'ArrowRight'){ e.preventDefault(); next(); }
  else if (e.key === 'ArrowLeft'){ back(); }
  else if (/^[0-9]$/.test(e.key)){ const n = e.key === '0' ? 10 : +e.key; if (n <= FLOW.length) go(n - 1); }
});
draw();
function say(e){ e.preventDefault(); const t=document.getElementById('text').value.trim(); if(t) run(['say',t],'“'+t+'”'); }
async function phone(){
  try{ const j = await (await fetch('/phone')).json(); const p=document.getElementById('phone');
    p.textContent = j.connected ? 'Phone connected' : 'No phone: plug it in and allow USB debugging'; p.className = j.connected?'':'off'; }catch(e){}
}
phone(); setInterval(phone, 5000);
</script></body></html>"""


def page():
    parts = []
    for section, items in SCENES:
        buttons = "".join(
            f'<button onclick=\'run({json.dumps(args)}, {json.dumps(label)})\'><b>{html.escape(label)}</b>'
            f'<small>{html.escape(hint)}</small></button>'
            for label, args, hint in items
        )
        parts.append(f"<h2>{html.escape(section)}</h2><div class='grid'>{buttons}</div>")
    flow = "".join(
        f'<button onclick="go({i})"><i>{i + 1}</i><b>{html.escape(label)}</b><small>{html.escape(hint)}</small></button>'
        for i, (label, args, hint) in enumerate(FLOW)
    )
    flow_json = json.dumps([[label, args] for label, args, _ in FLOW]).replace("</", "<\\/")
    return PAGE.replace("__SECTIONS__", "".join(parts)).replace("__FLOW__", flow).replace("__FLOWJSON__", flow_json)


def phone_connected():
    try:
        out = subprocess.run(["adb", "devices"], capture_output=True, text=True, timeout=5).stdout
    except (OSError, subprocess.TimeoutExpired):
        return False
    return any(line.strip().endswith("\tdevice") for line in out.splitlines()[1:])


class Handler(BaseHTTPRequestHandler):
    def send(self, code, body, kind="application/json"):
        data = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", f"{kind}; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/":
            self.send(200, page(), "text/html")
        elif path == "/phone":
            self.send(200, json.dumps({"connected": phone_connected()}))
        else:
            self.send(404, json.dumps({"error": "not found"}))

    def do_POST(self):
        if urlparse(self.path).path != "/run":
            return self.send(404, json.dumps({"error": "not found"}))
        try:
            length = int(self.headers.get("Content-Length", 0))
            args = json.loads(self.rfile.read(min(length, 4000)) or b"{}").get("args", [])
        except (ValueError, AttributeError):
            return self.send(400, json.dumps({"ok": False, "output": "Bad request"}))
        # Only the scenes on the page, or "say" with one short sentence; never anything else.
        ok_say = len(args) == 2 and args[0] == "say" and isinstance(args[1], str) and 0 < len(args[1]) <= 200
        if not (ok_say or tuple(args) in ALLOWED):
            return self.send(400, json.dumps({"ok": False, "output": "Unknown scene"}))
        if not busy.acquire(blocking=False):
            return self.send(409, json.dumps({"ok": False, "output": "Still running the last scene, one moment."}))
        try:
            r = subprocess.run([str(DEMO), *args], capture_output=True, text=True, timeout=90)
            out = (r.stdout + r.stderr).strip()
            self.send(200, json.dumps({"ok": r.returncode == 0, "output": out}))
        except subprocess.TimeoutExpired:
            self.send(200, json.dumps({"ok": False, "output": "Took too long; check the phone."}))
        finally:
            busy.release()

    def log_message(self, *a):  # keep the terminal quiet
        pass


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    url = f"http://127.0.0.1:{PORT}/"
    print(f"YOUiKI demo remote: {url}  (Ctrl+C to stop)")
    if not os.environ.get("NO_BROWSER"):
        threading.Timer(0.5, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass

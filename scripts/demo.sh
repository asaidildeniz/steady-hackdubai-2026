#!/usr/bin/env bash
# Drives the YOUiKI demo on a phone connected by USB, so on stage nothing needs typing on the phone.
# Needs adb (Android platform tools) and python3 on this Mac, USB debugging on the phone, and the demo build installed.
# It only taps and types on the phone, like a person would; nothing is sent anywhere and nothing is saved.
#
#   ./scripts/demo.sh list                    every scene below
#   ./scripts/demo.sh home                    back to Home (Check in)
#   ./scripts/demo.sh say "any sentence"      types it on Home and taps Find what helps
#   ./scripts/demo.sh exam | lonely | faith | homesick | overwhelmed | grateful    a ready sentence
#   ./scripts/demo.sh story <id> [read|walk]  opens a story: worry, down, faith, lonely, grades
#   ./scripts/demo.sh stories                 the list of stories
#   ./scripts/demo.sh story-start             in a walk-through: taps "Let's start"
#   ./scripts/demo.sh story-exams             in the worry walk-through: taps "Studies or exams"
#   ./scripts/demo.sh find-people             on Find someone: picks Anxious and taps Find people
#   ./scripts/demo.sh breathe | untangle      opens Breathe or Untangle
#   ./scripts/demo.sh unsafe                  taps "I don't feel safe right now" on Home
#   ./scripts/demo.sh crisis                  types a crisis phrase: Need help now opens (demo never dials)
#   ./scripts/demo.sh needhelp | talk         opens Need help now, or Talk to someone
#   ./scripts/demo.sh helpers                 opens Find someone (pastors and counsellors)
#   ./scripts/demo.sh call                    Talk to someone: taps Call on Example pastor (opens the dialer, never dials)
set -euo pipefail

APP=com.steady.hackdubai
UI=/sdcard/youiki-ui.xml

# Ready sentences: short, everyday, and each one lands on a different page.
sentence() {
  case "$1" in
    exam) echo "I have an exam tomorrow and I can't stop worrying" ;;
    lonely) echo "I feel lonely, I have no friends here" ;;
    faith) echo "I feel far from God lately" ;;
    homesick) echo "I miss my family back home so much" ;;
    overwhelmed) echo "I have too many deadlines and I can't keep up" ;;
    grateful) echo "Today was a good day, I feel grateful" ;;
    crisis) echo "I dont want to be here anymore" ;;
    *) return 1 ;;
  esac
}

# Where a thing is on screen: the centre of the first element whose text or accessibility label starts with $1.
find_xy() {
  adb shell uiautomator dump "$UI" >/dev/null 2>&1 || true
  adb shell cat "$UI" 2>/dev/null | python3 -c '
import re, sys, html
want = sys.argv[1]
for node in re.finditer(r"<node [^>]*>", sys.stdin.read()):
    n = node.group(0)
    text = html.unescape(re.search(r"\btext=\"([^\"]*)\"", n).group(1))
    desc = html.unescape(re.search(r"content-desc=\"([^\"]*)\"", n).group(1))
    if (text and text.startswith(want)) or (desc and desc.startswith(want)):
        x1, y1, x2, y2 = map(int, re.search(r"bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"", n).groups())
        print((x1 + x2) // 2, (y1 + y2) // 2)
        break
' "$1"
}

# Waits up to $2 seconds (default 6) for $1 to show, scrolling down when asked ($3 = scroll).
wait_for() {
  local label=$1 secs=${2:-6} scroll=${3:-} xy
  for _ in $(seq 1 "$secs"); do
    xy=$(find_xy "$label")
    if [ -n "$xy" ]; then echo "$xy"; return 0; fi
    if [ "$scroll" = scroll ]; then adb shell input swipe 540 1700 540 900 250; fi
    sleep 1
  done
  echo "Couldn't find \"$label\" on the phone's screen." >&2
  return 1
}

tap() {
  local xy
  xy=$(wait_for "$@")
  adb shell input tap $xy
  sleep 0.8
}

# Types like a keyboard. Spaces become %s and quotes are escaped for the phone's shell.
type_text() {
  local t=$1
  t=${t//\'/\'\\\'\'}
  t=${t// /%s}
  adb shell "input text '$t'"
}

# Opens a screen of the app straight away by its link (steady://<screen>), starting the app if needed.
open_screen() {
  adb shell am start -W -a android.intent.action.VIEW -d "steady://$1" >/dev/null 2>&1
  sleep 1
}

# Home is Check in.
home() {
  open_screen home
  wait_for 'Find what helps' 8 >/dev/null
}

say() {
  home
  tap 'How you are feeling'
  type_text "$1"
  adb shell input keyevent KEYCODE_ESCAPE # closes the keyboard, so Find what helps is in view
  sleep 0.5
  tap 'Find what helps'
}

story() {
  local id=${1:?which story: worry, down, faith, lonely, grades} mode=${2:-}
  case "$id" in worry | down | faith | lonely | grades) ;; *) echo "Unknown story: $id (worry, down, faith, lonely, grades)" >&2; exit 1 ;; esac
  case "$mode" in
    read) open_screen "story-read?id=$id" ;;
    walk) open_screen "story-walk?id=$id" ;;
    '') open_screen "story?id=$id" ;;
    *) echo "Mode is read or walk" >&2; exit 1 ;;
  esac
}

case "${1:-list}" in
  list) grep '^#   ' "$0" | sed 's/^#   //' ;;
  home) home ;;
  say) say "${2:?say needs a sentence in quotes}" ;;
  exam | lonely | faith | homesick | overwhelmed | grateful | crisis) say "$(sentence "$1")" ;;
  story) story "${2:-}" "${3:-}" ;;
  stories) open_screen stories ;;
  story-start) tap "Let's start" 15 scroll ;;
  story-exams) tap 'Studies or exams' 15 scroll ;;
  find-people) tap 'Anxious' 6 scroll; tap 'Find people' 6 scroll ;;
  breathe) open_screen breathing ;;
  untangle) open_screen untangle ;;
  unsafe) home; tap 'I don' 6 scroll ;;
  needhelp) open_screen need-help ;;
  talk) open_screen talk-to-someone ;;
  helpers) open_screen find-helper ;;
  call) open_screen talk-to-someone; tap 'Call Example pastor' 8 scroll
    xy=$(wait_for 'Just once' 3 2>/dev/null) && adb shell input tap $xy || true ;; # Android may ask which app; the dial pad opens, nothing is dialled
  *) echo "Unknown scene: $1" >&2; "$0" list; exit 1 ;;
esac

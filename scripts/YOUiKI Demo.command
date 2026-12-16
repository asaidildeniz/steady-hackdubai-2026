#!/bin/bash
# Double-click in Finder to open the YOUiKI demo remote in your browser. Close this window to stop it.
cd "$(dirname "$0")/.." && exec python3 scripts/demo-remote.py

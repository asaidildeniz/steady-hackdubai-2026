#!/bin/zsh
# Saves the Calendly OAuth app's client ID and secret as Supabase server secrets (never in the app, never in git).
# You type them; they go straight to Supabase through a private temporary file that is deleted afterwards.
set -e
cd "$(dirname "$0")/.."
print -n "Calendly client ID: "; read -r CID
print -n "Calendly client secret (hidden as you type): "; read -rs CSEC; print
[[ -n "$CID" && -n "$CSEC" ]] || { print "Both values are needed. Nothing was saved."; exit 1; }
umask 077
TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT
print "CALENDLY_CLIENT_ID=$CID\nCALENDLY_CLIENT_SECRET=$CSEC" > "$TMP"
supabase secrets set --env-file "$TMP" --yes > /dev/null
print "Saved on Supabase: CALENDLY_CLIENT_ID and CALENDLY_CLIENT_SECRET."

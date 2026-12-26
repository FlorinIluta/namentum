#!/bin/sh
# Starts Namentum and opens it in your browser. It keeps running in the background; choose Quit in Namentum to stop it.
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd) || exit 1
start="$here/namentum/app/start_namentum.cjs"
if [ ! -f "$start" ]; then
  echo "The namentum folder is not next to this file."
  echo "Extract the whole zip file, then start Namentum from the new folder."
  exit 1
fi
node=$(command -v node || true)
for n in /usr/local/bin/node /opt/homebrew/bin/node; do
  if [ -z "$node" ] && [ -x "$n" ]; then node=$n; fi
done
if [ -z "$node" ]; then
  echo "Namentum needs Node.js, a free program that is not on this computer yet."
  echo "Install it from https://nodejs.org, then start Namentum again."
  exit 1
fi
"$node" "$start"
code=$?
if [ "$code" -ne 0 ] && [ "$code" -ne 3 ]; then
  echo "Namentum could not start."
  echo "Install the newest Node.js from https://nodejs.org, then start Namentum again."
fi
exit "$code"

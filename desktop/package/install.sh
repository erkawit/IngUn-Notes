#!/bin/sh
# Installs IngUn Notes for this user, without administrator rights. "./install.sh remove" takes it away again.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
bin=$HOME/.local/bin/ingun-notes
entry=$HOME/.local/share/applications/ingun-notes.desktop
icon=$HOME/.local/share/icons/hicolor/256x256/apps/ingun-notes.png
if [ "${1:-}" = remove ]; then
  rm -f "$bin" "$entry" "$icon"
  echo "IngUn Notes was removed. Your notes and settings are still there."
  exit
fi
mkdir -p "$(dirname "$bin")" "$(dirname "$entry")" "$(dirname "$icon")"
# A running program cannot be written to, but another one can take its place.
cp "$here/ingun-notes" "$bin.new"
chmod 755 "$bin.new"
mv "$bin.new" "$bin"
sed "s|^Exec=ingun-notes|Exec=\"$bin\"|" "$here/ingun-notes.desktop" > "$entry"
cp "$here/ingun-notes.png" "$icon"
if command -v ldd > /dev/null && ldd "$bin" | grep -q "not found"; then
  echo "Some libraries are missing. Install WebKitGTK 4.1, for example the package webkit2gtk4.1 or webkit2gtk-4.1:"
  ldd "$bin" | grep "not found"
fi
echo "IngUn Notes is in your list of apps now."

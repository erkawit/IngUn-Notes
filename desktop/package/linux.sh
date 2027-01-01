#!/bin/sh
# Packs a built binary for Linux: linux.sh <binary> <output folder>
set -eu
root=$(cd "$(dirname "$0")/../.." && pwd)
version=$(sed -n 's/^version = "\(.*\)"/\1/p' "$root/Cargo.toml" | head -1)
out=$2
mkdir -p "$out"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT

deb=$stage/deb
install -Dm755 "$1" "$deb/usr/bin/ingun-notes"
install -Dm644 "$root/desktop/package/ingun-notes.desktop" "$deb/usr/share/applications/ingun-notes.desktop"
install -Dm644 "$root/assets/icon-256.png" "$deb/usr/share/icons/hicolor/256x256/apps/ingun-notes.png"
mkdir -p "$deb/DEBIAN"
cat > "$deb/DEBIAN/control" <<END
Package: ingun-notes
Version: $version
Section: editors
Priority: optional
Architecture: amd64
Depends: libwebkit2gtk-4.1-0, libgtk-3-0t64 | libgtk-3-0, libc6 (>= 2.35)
Recommends: xdg-utils, gnome-keyring | kwalletmanager
Installed-Size: $(du -sk "$deb/usr" | cut -f1)
Maintainer: IngUn Soft Tech <erkawit@users.noreply.github.com>
Homepage: https://github.com/erkawit/IngUn-Notes
Description: Notes on every device, kept in your own Google Drive
 IngUn Notes keeps notes and lists on the computer and syncs them through
 the folder "IngUn Notes" in the Google Drive of the person who uses it.
END
dpkg-deb --root-owner-group -Zxz --build "$deb" "$out/IngUn-Notes-Linux-x64.deb"

folder=$stage/ingun-notes
mkdir "$folder"
install -m755 "$1" "$folder/ingun-notes"
install -m755 "$root/desktop/package/install.sh" "$folder/install.sh"
cp "$root/desktop/package/ingun-notes.desktop" "$folder/"
cp "$root/assets/icon-256.png" "$folder/ingun-notes.png"
tar -C "$stage" --owner=0 --group=0 -czf "$out/IngUn-Notes-Linux-x64.tar.gz" ingun-notes
ls -l "$out"

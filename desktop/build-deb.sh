#!/bin/sh
# Builds plainsight_<version>_amd64.deb.
# Needs: node + npm, python3, dpkg-deb, rsvg-convert (Debian package librsvg2-bin), internet access.
set -e
cd "$(dirname "$0")"
HERE=$(pwd)
VER=$(node -p "require('./package.json').version")
W=$(mktemp -d)
trap 'rm -rf "$W"' EXIT
A="$W/app"; R="$W/root"; V="$A/vendor"

echo "Downloading Electron, libraries and fonts..."
(cd "$W" && npm init -y >/dev/null && npm i --no-audit --no-fund --silent \
  electron@33.2.1 marked@12.0.2 dompurify@3.1.6 @highlightjs/cdn-assets@11.9.0 katex@0.16.9 \
  @fontsource/literata@5 @fontsource/inter@5 @fontsource/jetbrains-mono@5)
N="$W/node_modules"

echo "Assembling the app..."
mkdir -p "$V/katex" "$V/fonts"
cp "$N/marked/marked.min.js" "$N/dompurify/dist/purify.min.js" "$N/@highlightjs/cdn-assets/highlight.min.js" "$V/"
cp "$N/katex/dist/katex.min.js" "$N/katex/dist/katex.min.css" "$V/katex/"
cp -r "$N/katex/dist/fonts" "$V/katex/"
find "$V/katex/fonts" -type f ! -name '*.woff2' -delete
: > "$V/fonts/fonts.css"
for spec in "literata:400 600 700 400-italic" "inter:400 500 600" "jetbrains-mono:400 500"; do
  p=${spec%%:*}
  mkdir -p "$V/fonts/$p/files"
  for w in ${spec#*:}; do sed "s#\./files/#./$p/files/#g" "$N/@fontsource/$p/$w.css" >> "$V/fonts/fonts.css"; done
done
grep -o "\./[a-z-]*/files/[^)]*\.woff2" "$V/fonts/fonts.css" | sort -u | while read -r f; do
  p=$(echo "$f" | cut -d/ -f2); cp "$N/@fontsource/$p/files/$(basename "$f")" "$V/fonts/$p/files/"
done
python3 make-page.py ../index.html "$A/index.html"
cp main.js preload.js package.json "$A/"
rsvg-convert -w 512 -h 512 icon.svg -o "$A/icon.png"

echo "Building the package..."
mkdir -p "$R/DEBIAN" "$R/opt" "$R/usr/bin" "$R/usr/share/applications" "$R/usr/share/doc/plainsight" "$R/usr/share/icons/hicolor/scalable/apps"
cp -r "$N/electron/dist" "$R/opt/plainsight"
mv "$R/opt/plainsight/electron" "$R/opt/plainsight/plainsight"
rm -f "$R/opt/plainsight/resources/default_app.asar"
cp -r "$A" "$R/opt/plainsight/resources/app"
for s in 16 32 48 64 128 256 512; do
  mkdir -p "$R/usr/share/icons/hicolor/${s}x${s}/apps"
  rsvg-convert -w $s -h $s icon.svg -o "$R/usr/share/icons/hicolor/${s}x${s}/apps/plainsight.png"
done
cp icon.svg "$R/usr/share/icons/hicolor/scalable/apps/plainsight.svg"
ln -s /opt/plainsight/plainsight "$R/usr/bin/plainsight"
cp ../LICENSE "$R/usr/share/doc/plainsight/copyright"
cat >> "$R/usr/share/doc/plainsight/copyright" <<'EOF'

Bundled third-party software:
- Electron (MIT), Chromium (see LICENSES.chromium.html in /opt/plainsight)
- marked 12.0.2 (MIT), DOMPurify 3.1.6 (Apache-2.0 / MPL-2.0), highlight.js 11.9.0 (BSD-3-Clause), KaTeX 0.16.9 (MIT)
- Literata, Inter, JetBrains Mono fonts (SIL Open Font License 1.1) via Fontsource
EOF
cat > "$R/usr/share/applications/plainsight.desktop" <<'EOF'
[Desktop Entry]
Name=Plainsight
GenericName=Markdown Editor
Comment=Write Markdown with live preview
Exec=/opt/plainsight/plainsight %F
Icon=plainsight
Type=Application
Terminal=false
Categories=Office;TextEditor;Utility;
MimeType=text/markdown;text/x-markdown;
Keywords=markdown;editor;notes;writing;md;
StartupWMClass=Plainsight
EOF
SIZE=$(du -sk "$R/opt" "$R/usr" | awk '{s+=$1} END{print s}')
cat > "$R/DEBIAN/control" <<EOF
Package: plainsight
Version: $VER
Section: editors
Priority: optional
Architecture: amd64
Installed-Size: $SIZE
Maintainer: Arun Khattri <akhattri@gmail.com>
Depends: libgtk-3-0 | libgtk-3-0t64, libnss3, libnotify4, libxss1, libxtst6, xdg-utils, libatspi2.0-0 | libatspi2.0-0t64, libuuid1, libsecret-1-0, libgbm1, libasound2 | libasound2t64, libdrm2
Homepage: https://github.com/akhats/plainsight
Description: Distraction-free Markdown editor with live preview
 Plainsight renders Markdown into formatted text as soon as you leave a
 block; click any block to edit its source again. It supports task lists,
 tables, highlighted code, maths, embedded images, an outline sidebar,
 source, focus and typewriter modes, and opens and saves .md files.
EOF
cat > "$R/DEBIAN/postinst" <<'EOF'
#!/bin/sh
set -e
if [ -f /opt/plainsight/chrome-sandbox ]; then
  chown root:root /opt/plainsight/chrome-sandbox
  chmod 4755 /opt/plainsight/chrome-sandbox
fi
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database -q /usr/share/applications || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q -t -f /usr/share/icons/hicolor || true
exit 0
EOF
cat > "$R/DEBIAN/postrm" <<'EOF'
#!/bin/sh
set -e
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database -q /usr/share/applications || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q -t -f /usr/share/icons/hicolor || true
exit 0
EOF
chmod 755 "$R/DEBIAN/postinst" "$R/DEBIAN/postrm"
find "$R" -type d -exec chmod 755 {} +
find "$R/usr" "$R/opt/plainsight/resources" -type f -exec chmod 644 {} +
chmod 755 "$R/opt/plainsight/plainsight" "$R/opt/plainsight/chrome_crashpad_handler"
dpkg-deb --root-owner-group -Zxz --build "$R" "$HERE/plainsight_${VER}_amd64.deb" >/dev/null
echo "Built $HERE/plainsight_${VER}_amd64.deb"

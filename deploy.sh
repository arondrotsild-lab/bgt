#!/bin/zsh
# Публикация: проставляет новую версию файлам (сброс кэша у всех телефонов) и пушит на GitHub Pages.
set -e
cd "$(dirname "$0")"
VER=$(date +%Y%m%d%H%M%S)
sed -i '' -E "s/(css\/app\.css|js\/[a-z]+\.js)(\?v=[0-9]+)?\"/\1?v=$VER\"/g" index.html
sed -i '' -E "s/const V='bgt-[^']*'/const V='bgt-$VER'/" sw.js
git add -A && git commit -qm "${1:-Update} (v$VER)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" && git push -q && echo "published v$VER"

#!/usr/bin/env bash
set -euo pipefail

rm -rf dist
mkdir -p dist/js dist/img/thumbs

cp img/thumbs/*.webp dist/img/thumbs/
cp img/og.png img/og-timeline.png dist/img/
for f in fonts favicon.ico polo.png rafael-polo-cv.pdf 0xCE8E94C8EDA640B6.pub.txt CNAME robots.txt docs; do
    [ -e "$f" ] && cp -r "$f" dist/
done

cat js/springy.js js/graph.js js/springyui.js js/portfolio.js \
    | bunx esbuild@0.28.2 --minify --loader=js --log-level=warning > dist/js/app.js
hash8() { { md5 -q "$1" 2>/dev/null || md5sum "$1"; } | cut -c1-8; }
app_v=$(hash8 dist/js/app.js)
bunx esbuild@0.28.2 js/lang.js --minify --log-level=warning --outfile=dist/js/lang.js
lang_v=$(hash8 dist/js/lang.js)
bunx esbuild@0.28.2 style.css --minify --outdir=dist --log-level=warning
css_v=$(hash8 dist/style.css)

mkdir -p dist/timeline dist/ontografia
bunx esbuild@0.28.2 timeline/dados.js --minify --log-level=warning --outfile=dist/timeline/dados.js

for f in index.html curriculum.html timeline/index.html ontografia/index.html docs/*.html; do
    bunx html-minifier-terser@7.2.0 \
        --collapse-whitespace \
        --conservative-collapse \
        --remove-comments \
        --minify-css true \
        --minify-js true \
        -o "dist/$f" "$f"
done

perl -0pi -e 's#(\s*<script defer(?:="defer")? src="js/[^"]+"></script>)+#<script defer src="js/app.js?v='"$app_v"'"></script>#' dist/index.html
perl -pi -e 's#href="style\.css(\?v=[^"]*)?"#href="style.css?v='"$css_v"'"#g' dist/index.html dist/curriculum.html
perl -pi -e 's#src="js/lang\.js(\?v=[^"]*)?"#src="js/lang.js?v='"$lang_v"'"#g' dist/index.html dist/curriculum.html
grep -q 'src="js/app.js' dist/index.html
grep -q "style.css?v=$css_v" dist/index.html
grep -q "style.css?v=$css_v" dist/curriculum.html
grep -q "js/lang.js?v=$lang_v" dist/index.html
grep -q "js/lang.js?v=$lang_v" dist/curriculum.html

# a file that skipped the minifier keeps its line breaks: stop the deploy
find dist -type f \( -name '*.js' -o -name '*.css' \) | while read -r f; do
    [ "$(wc -l < "$f")" -le 1 ] || { echo "not minified: $f" >&2; exit 1; }
done

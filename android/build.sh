#!/bin/bash
# Builds barfili-raah.apk. Needs: javac, aapt, dalvik-exchange, zipalign, apksigner, libandroid-23-java (all in Ubuntu's apt).
# KEY_STORE and KEY_PASS point at your signing key; keep that key private and out of Git.
set -e
cd "$(dirname "$0")"
GAME=${GAME:-../barfili-raah}; THREE=${THREE:-three.min.js}; JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
CODE=${CODE:-1}; NAME=${NAME:-1.0}; OUT=${OUT:-barfili-raah.apk}
rm -rf build && mkdir -p build/assets/www build/cls build/stub build/gen
cp -r "$GAME"/. build/assets/www/ && cp -r www_add/. build/assets/www/ && cp "$THREE" build/assets/www/three.min.js
python3 - <<'P'
p='build/assets/www/index.html';s=open(p).read()
import re
s,a=re.subn(r'<link[^>]*fonts\.googleapis[^>]*>','<link rel="stylesheet" href="fonts/fonts.css">',s);s=re.sub(r'<link[^>]*(preconnect|dns-prefetch)[^>]*>\n?','',s)
s,b=re.subn(r'https://cdn\.jsdelivr\.net/npm/three@[^"]*','three.min.js',s);s,c=re.subn('</body>','<script src="app.js"></script>\n</body>',s)
assert a==b==c==1,(a,b,c);assert not re.search(r'(src|href)="https?:',s),'still loads from the internet'
open(p,'w').write(s)
P
aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -A build/assets -I "$JAR" -F build/raw.apk -0 webp -0 bin -0 woff2 --min-sdk-version 24 --target-sdk-version 34 --version-code "$CODE" --version-name "$NAME"
J=$(find build/gen src -name '*.java')
javac -nowarn --release 8 -cp "$JAR" -d build/stub stub/android/webkit/*.java
javac -nowarn --release 8 -Xlint:-options -cp "$JAR:build/stub" -d build/cls $J
dalvik-exchange --dex --min-sdk-version=24 --output=build/classes.dex build/cls
(cd build && aapt add raw.apk classes.dex >/dev/null)
zipalign -f -p 4 build/raw.apk build/aligned.apk
apksigner sign --ks "$KEY_STORE" --ks-pass "pass:$KEY_PASS" --min-sdk-version 24 --out "$OUT" build/aligned.apk
apksigner verify --min-sdk-version 24 --print-certs "$OUT" | head -2

#!/usr/bin/env bash
# Builds gtaw-lspd-cad.asi with MinGW-w64 (cross-compile on Linux or native in MSYS2).
# Output: build/gtaw-lspd-cad.asi and a ready-to-copy folder, build/package/.
# DEV=1 tools/build-mingw.sh makes a developer build that reads the page files from
# gtaw-lspd-cad-web\ next to the .asi, so page edits show up without rebuilding.
set -euo pipefail
cd "$(dirname "$0")/.."

# Tool names: the prefixed MinGW-w64 names on Linux, the plain ones inside MSYS2 MINGW64.
pick() { for t in "$@"; do command -v "$t" >/dev/null 2>&1 && { echo "$t"; return; }; done; true; }
PY=$(pick python3 python)
CXX=$(pick x86_64-w64-mingw32-g++-win32 x86_64-w64-mingw32-g++)
RC=$(pick x86_64-w64-mingw32-windres)
if [ -n "${MSYSTEM:-}" ]; then
  [ -n "$CXX" ] || CXX=$(pick g++)
  [ -n "$RC" ] || RC=$(pick windres)
fi
for v in PY CXX RC; do
  [ -n "${!v}" ] || { echo "Missing build tool ($v). See Build in README.md." >&2; exit 1; }
done
CC="${CXX/g++/gcc}"

"$PY" tools/bundle.py
"$PY" tools/embed.py

DEFS=()
[ "${DEV:-0}" = 1 ] && DEFS+=(-DCAD_DEV_BUILD)
OBJ=$(mktemp -d); trap 'rm -rf "$OBJ"' EXIT

"$RC" --preprocessor="$CC" \
  --preprocessor-arg=-E --preprocessor-arg=-xc-header --preprocessor-arg=-DRC_INVOKED \
  -i resources/gtaw-lspd-cad.rc -o "$OBJ/resource.o" --output-format=coff

"$CXX" -std=c++17 -O2 -DNDEBUG -DWIN32_LEAN_AND_MEAN -Wall -Wextra -Wno-unknown-pragmas \
  -fstack-protector-strong "${DEFS[@]}" -I src \
  src/app/*.cpp src/config/*.cpp src/model/core/*.cpp src/model/cdp/*.cpp build/payload_data.cpp "$OBJ/resource.o" \
  -o build/gtaw-lspd-cad.asi \
  -shared -static -static-libgcc -static-libstdc++ -Wl,--exclude-all-symbols \
  -Wl,--nxcompat -Wl,--dynamicbase -Wl,--high-entropy-va -Wl,--no-insert-timestamp -lwinhttp

# Package: the .asi and the font license, which has to ship alongside the
# embedded font. A developer build also gets the page bundle it reads from disk.
rm -rf build/package && mkdir -p build/package
cp build/gtaw-lspd-cad.asi build/package/
if [ "${DEV:-0}" = 1 ]; then
  mkdir -p build/package/gtaw-lspd-cad-web
  cp build/web/c1.js build/web/c1.css build/package/gtaw-lspd-cad-web/
fi
cp web/view/fonts/OFL.txt build/package/LICENSE-Arimo-OFL.txt
ls -l build/gtaw-lspd-cad.asi

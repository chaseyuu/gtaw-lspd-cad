#!/usr/bin/env python3
"""Bundles the page-side code into build/web/c1.js and build/web/c1.css.

c1.js  = web/model/core.js + web/view/{shell,callhud}.js + web/view/icons.svg + i18n/{tr,en}.js
c1.css = embedded Arimo font + web/view/{skin,shell,dialogs,night,callhud}.css
"""
import base64, json, os

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, 'build', 'web')
os.makedirs(out, exist_ok=True)


def read(*parts):
    with open(os.path.join(root, *parts), encoding='utf-8') as f:
        return f.read()


# The language packs are inlined into the core, which has no other way to load files.
lang = ''.join(read('i18n', name) for name in ('tr.js', 'en.js'))
js = (read('web', 'model', 'core.js')
      .replace('/*@LANG@*/', lang)
      .replace('/*@ICONS@*/', 'var ICONS = ' + json.dumps(read('web', 'view', 'icons.svg')) + ';')
      .replace('/*@SHELL@*/', read('web', 'view', 'shell.js'))
      .replace('/*@HUD@*/', read('web', 'view', 'callhud.js')))
with open(os.path.join(out, 'c1.js'), 'w', encoding='utf-8') as f:
    f.write(js)

# Embedded font: Arimo (SIL OFL 1.1, see web/view/fonts/OFL.txt). Loaded from a data: URI, so
# the page never makes a network request for it.
FONTS = [
    ('arimo-latin.woff2',
     'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, '
     'U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'),
    ('arimo-latin-ext.woff2',
     'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, '
     'U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF'),
]
faces = '/* Arimo - Copyright 2020 The Arimo Project Authors, SIL Open Font License 1.1 */\n'
for name, ranges in FONTS:
    with open(os.path.join(root, 'web', 'view', 'fonts', name), 'rb') as f:
        data = base64.b64encode(f.read()).decode()
    faces += ("@font-face{font-family:'C1 Arimo';font-style:normal;font-weight:400 700;font-display:block;"
              "src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}\n" % (data, ranges))
css = faces + '\n'.join(read('web', 'view', n) for n in ('skin.css', 'shell.css', 'dialogs.css', 'night.css', 'callhud.css'))
with open(os.path.join(out, 'c1.css'), 'w', encoding='utf-8') as f:
    f.write(css)

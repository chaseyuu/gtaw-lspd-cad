# GTA World – LSPD CAD

A FiveM client plugin (`.asi`) that redraws the in-game Mobile CAD in GTA World with a cleaner, more
compact layout. The CAD is a web page, so the plugin works only on that page and draws the new
interface over it. Every button you press still goes to the original CAD. It runs entirely locally on your PC.

It covers every CAD page. You can switch the language from the settings window and add an optional
watch suffix to your own call sign. Inspired by the PremierOne Mobile Client used by the LAPD. Only
the look is replaced. The functions stay the server's own, so buttons that exist in the real-life CAD
but not on the server are not implemented. 

To use it in the game, open the CAD's settings and switch the theme from the default to <b>Windows XP</b>.

<table>
<tr>
<td align="center"><img src="docs/home.png" width="430" alt="The CAD, not logged in"></td>
<td align="center"><img src="docs/logged-in.png" width="430" alt="The CAD, logged in"></td>
</tr>
<tr>
<td align="center">home, not logged in</td>
<td align="center">home, logged in</td>
</tr>
<tr>
<td align="center"><img src="docs/dmv.png" width="430" alt="The DMV page, stolen vehicles"></td>
<td align="center"><img src="docs/units.png" width="430" alt="The Units page"></td>
</tr>
<tr>
<td align="center">dmv, stolen vehicles list</td>
<td align="center">units, all names fictional</td>
</tr>
</table>

You can try the live demo [here](https://chasee.dev/mobile-cad/).

## Features

1. **Every page redrawn:** home, calls, units, broadcasts, DMV, the status buttons and the dialogs,
   with the game's blue notification bar hidden.
2. **The server's own controls:** the new interface does not talk to the server. A real click on it is
   passed to the original control, and scripted clicks on the new interface are ignored.
3. **Reconnects by itself:** if the CAD is reloaded, or the game starts after the plugin is loaded,
   the interface comes back without any action from you.
4. **Changes without a restart:** edit the ini, or change the language in the settings window, and the
   running game follows within a couple of seconds.
5. **One file, no dependencies:** the plugin is a single `.asi`. The page script, styles and font are
   built into it.

## Installation

Download `gtaw-lspd-cad.asi` from [Releases](../../releases) and put it in:

```
%LOCALAPPDATA%\FiveM\FiveM.app\plugins\
```

`gtaw-lspd-cad.ini` is created next to it the first time the game starts. Not supported on servers
with pure mode enabled. To remove it, delete the `.asi` and the ini, or set `enabled=0` in the ini.

## Settings

Open the CAD's settings window with the gear icon in the taskbar.

| Setting | Meaning |
|---------|---------|
| Theme | The CAD's own setting. Use Windows XP. |
| Language | English or Turkish. Starts in English. |
| Watch Tag | Turns the `-W` suffix on your call sign on or off. |
| Watch | Auto (time based), or choose from several options. |

`gtaw-lspd-cad.ini` is created next to the `.asi` on the first start and re-read every two seconds.

```ini
enabled=1      ; 0 = the original CAD comes back
lang=auto      ; auto = the choice in the settings window, tr or en = fixed
```

The log is `gtaw-lspd-cad.log` in the same folder.

## Safety

This is a UI plugin. It gives no gameplay advantage, but it is not publicly known exactly which kinds
of plugins FiveM's anti-cheat flags or bans automatically. Plugins that change interfaces with a
similar method have run for more than a month without being flagged, and no ban has been reported.
Even so, use it at your own discretion. This is everything it does:

- **One local connection.** A background thread connects to FiveM's own DevTools port on
  `127.0.0.1:13172`. Any other address is refused, and no proxy is used.
- **Only the CAD page changes.** The plugin finds the CAD frame and runs its script in an isolated
  JavaScript world inside it. The script reads the original CAD, draws the new interface and passes
  clicks on.
- **Clicks stay the server's own.** Only real clicks from you are forwarded to the original
  controls. The page script makes no network requests and sends nothing to the game.
- **Nothing is hooked or read from memory.** The plugin does not read or write game memory, hook
  functions or call natives.
- **Plain files.** The plugin creates `gtaw-lspd-cad.ini` and the log next to the `.asi`, and nothing else. Your language and watch
  choices are kept in the CAD page's local storage.
- **Easy to remove.** `enabled=0` removes the interface while the game is running.

Some servers do not allow client plugins at all, and a rule against modified interfaces would cover
this too. Use it only where that is permitted.

## Building

You need the source code (Code, Download ZIP, then unzip it anywhere), and the tools below. The build
produces `gtaw-lspd-cad.asi` with the page script, styles and font built in.

### Windows

1. Install [MSYS2](https://www.msys2.org) in its default folder, `C:\msys64`. If it is somewhere
   else, set an environment variable named `MSYS2_ROOT` to that folder.
2. Make sure `%LOCALAPPDATA%\FiveM\FiveM.app\plugins` exists (create it if it does not) and close
   the game.
3. Double-click `tools\install.bat` in the source folder. The first time, it asks to install the build
   tools (gcc, binutils and python) through MSYS2. Answer `Y` and wait; it takes a few minutes.
4. The script builds the plugin and copies `gtaw-lspd-cad.asi` to the plugins folder.
5. Start the game. `gtaw-lspd-cad.log` next to the `.asi` shows whether the plugin attached.

If something fails, the message names the step:

| Message | What to do |
|---------|------------|
| `FiveM plugins folder not found` | Create the folder from step 2. |
| `MSYS2 not found` | Install it in `C:\msys64`, or set `MSYS2_ROOT`. |
| `Could not copy the .asi` | The game is still running. Close it and run the script again. |
| `Build failed` | Read the compiler messages just above it. |

To build by hand, open the **MSYS2 MINGW64** shell (not the plain MSYS2 one) and run:

```
pacman -S --needed mingw-w64-x86_64-gcc mingw-w64-x86_64-binutils python
cd /c/path/to/the/source
tools/build-mingw.sh
```

`build/package/` then holds `gtaw-lspd-cad.asi` and the font license. Copy the `.asi` to the plugins
folder.

### Linux

Install `mingw-w64` and `python3` (for example `sudo apt install mingw-w64 python3`), then run
`tools/build-mingw.sh`. The result is in `build/package/`; copy it to the plugins folder on the
Windows machine.

### Developer Build

`DEV=1 tools/build-mingw.sh` (or `tools\install.bat dev`) makes a build that reads `c1.js` and
`c1.css` from `build/web` through a `gtaw-lspd-cad-web` link in the plugins folder, instead of the
copy built into the `.asi`. After `python3 tools/bundle.py` a change shows up without rebuilding
or restarting the game. Do not ship this build; the link only exists on your machine.

## Tests

Run `python3 tools/bundle.py`, then for example:

```
NODE_PATH=$(npm root -g) node tests/shell.js
```

The other suites are `i18n`, `run`, `pages`, `dialogs`, `units`, `flash` and `perf`. They need
Node.js and Playwright.

---
<div align="center"><sub>The bundled Arimo font is under the SIL Open Font License (<code>web/view/fonts/OFL.txt</code>).<br>
MIT © chaseyuu · <a href="LICENSE">license</a> · modified versions and forks must keep it and the copyright notice · Not affiliated with GTA World or FiveM.
</sub></div>

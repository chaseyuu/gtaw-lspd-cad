A FiveM client plugin that redraws the in-game Mobile CAD in GTA World with a cleaner, more compact layout.

- **Every page redrawn.** Home, calls, units, broadcasts and DMV, with the status buttons and the dialogs. The game's blue notification bar is hidden.
- **The server's own controls.** Every button still goes to the original CAD. Only real clicks are passed on.
- **Language.** English and Turkish, switched from the CAD's settings window.
- **Watch suffix.** An optional `-W` suffix on your own call sign, set automatically by time of day or picked by hand.
- **Scope.** Changes only the CAD page. It reads no game memory, hooks nothing, calls no natives and connects only to FiveM's own DevTools port on `127.0.0.1`.

### Installation
Put `gtaw-lspd-cad.asi` in `%LOCALAPPDATA%\FiveM\FiveM.app\plugins\`. The settings file `gtaw-lspd-cad.ini` is created next to it on first start. In the CAD's settings, switch the theme from the default to Windows XP. See [Safety](https://github.com/chaseyuu/gtaw-lspd-cad#safety).

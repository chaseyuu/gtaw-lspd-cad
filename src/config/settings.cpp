#include "config/settings.h"

#include "model/core/ini_values.h"
#include "model/core/paths.h"
#include "model/core/text.h"

void createSettingsFile()
{
    paths::writeNew(paths::beside(L"gtaw-lspd-cad.ini"),
        "# Settings for gtaw-lspd-cad. The file is re-read about every 2 seconds, so a change\r\n"
        "# applies without restarting the game.\r\n"
        "enabled=1      ; 0 = remove the interface and return to the original CAD\r\n"
        "lang=auto      ; auto = choose in the CAD's settings window (default English), tr = Turkish, en = English\r\n");
}

Settings loadSettings()
{
    Settings s;
    std::string raw;
    if (!paths::readFile(paths::beside(L"gtaw-lspd-cad.ini"), 64 * 1024, raw)) return s;
    for (const std::string& line : text::split(raw, '\n')) {
        std::string t = text::trim(line);
        if (t.empty() || t[0] == '#' || t[0] == ';') continue;
        size_t eq = t.find('=');
        if (eq == std::string::npos) continue;
        std::string k = text::lower(text::trim(t.substr(0, eq)));
        std::string v = t.substr(eq + 1);
        size_t cm = v.find_first_of(";#");          // trailing comment
        if (cm != std::string::npos) v = v.substr(0, cm);
        v = text::trim(v);
        if (k == "enabled") s.enabled = ini::toBool(v, s.enabled);
        else if (k == "lang") {
            v = text::lower(v);
            if (v == "auto" || v == "tr" || v == "en") s.lang = v;
        }
        else if (k == "mode") {
            v = text::lower(v);
            if (v == "skin" || v == "shell") s.mode = v;
        }
    }
    return s;
}

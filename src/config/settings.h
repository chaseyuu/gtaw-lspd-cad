#pragma once
#include <string>

// gtaw-lspd-cad.ini next to the .asi, created on first start. A missing file or bad values fall back
// to the defaults, so the plugin never needs it. It is re-read about every two seconds: flipping `enabled` to 0
// restores the original interface without restarting the game.
struct Settings
{
    bool enabled = true;          // 0 = uninstall the skin and leave the page alone
    std::string mode = "shell";   // "skin" = CSS only; "shell" = our own strip, info row and pages over the original DOM
    std::string lang = "auto";    // "auto" = the user's choice in the settings dialog (default English); "tr" / "en" = fixed
};

Settings loadSettings();

// Writes the default ini on first start. An existing file is never touched.
void createSettingsFile();

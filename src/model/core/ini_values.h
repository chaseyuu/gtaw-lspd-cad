#pragma once

#include <string>

// Value parsers for the settings file. Anything unrecognised gives back the default.
namespace ini {

bool toBool(const std::string& raw, bool fallback);                   // 1/0, true/false, yes/no, on/off
int toInt(const std::string& raw, int fallback, int min, int max);    // whole string, within [min, max]

}  // namespace ini

#pragma once

#include <string>
#include <vector>

// ASCII string helpers and UTF-8 conversion.
namespace text {

std::string trim(const std::string& s);
std::string lower(const std::string& s);
std::vector<std::string> split(const std::string& s, char sep);   // keeps empty fields
std::wstring toWide(const std::string& utf8);                     // empty on invalid UTF-8

}  // namespace text

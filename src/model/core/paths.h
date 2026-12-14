#pragma once

#include <windows.h>
#include <string>

// Files that live next to the .asi: settings, log and the dev bundle.
namespace paths {

void setModule(HINSTANCE module);              // called once at startup
std::wstring beside(const wchar_t* fileName);  // full path next to the .asi, empty if unknown

// Reads a whole file; fails if it is missing, unreadable or larger than maxBytes.
bool readFile(const std::wstring& path, size_t maxBytes, std::string& out);

// Creates a file with this content. Fails, and leaves the file alone, if it already exists.
bool writeNew(const std::wstring& path, const std::string& content);

}  // namespace paths

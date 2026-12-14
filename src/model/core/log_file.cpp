#include "model/core/log_file.h"
#include "model/core/paths.h"

#include <windows.h>
#include <cstdarg>
#include <cstdio>
#include <string>

namespace {

constexpr LONGLONG kRotateAt = 1024 * 1024;   // a larger log is started over at the next run
constexpr size_t kMaxLine = 2048;

CRITICAL_SECTION g_lock;
bool g_lockReady = false;
HANDLE g_file = INVALID_HANDLE_VALUE;

// Control characters are replaced so text from the page cannot start a new log line.
void flatten(std::string& s)
{
    for (char& c : s)
        if (static_cast<unsigned char>(c) < 0x20 || c == 0x7F) c = ' ';
}

}  // namespace

void LogFile::open()
{
    if (!g_lockReady) { InitializeCriticalSection(&g_lock); g_lockReady = true; }
    EnterCriticalSection(&g_lock);
    if (g_file == INVALID_HANDLE_VALUE) {
        std::wstring path = paths::beside(L"gtaw-lspd-cad.log");
        if (!path.empty()) {
            g_file = CreateFileW(path.c_str(), FILE_APPEND_DATA | GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE,
                                 nullptr, OPEN_ALWAYS, FILE_ATTRIBUTE_NORMAL, nullptr);
            LARGE_INTEGER size;
            if (g_file != INVALID_HANDLE_VALUE && GetFileSizeEx(g_file, &size) && size.QuadPart > kRotateAt) {
                CloseHandle(g_file);
                g_file = CreateFileW(path.c_str(), FILE_APPEND_DATA, FILE_SHARE_READ | FILE_SHARE_WRITE, nullptr,
                                     CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, nullptr);
            }
        }
    }
    LeaveCriticalSection(&g_lock);
}

void LogFile::write(const char* level, const char* fmt, ...)
{
    if (!g_lockReady) return;
    char body[kMaxLine];
    va_list ap;
    va_start(ap, fmt);
    int n = _vsnprintf(body, sizeof(body) - 1, fmt, ap);
    va_end(ap);
    if (n < 0 || n >= static_cast<int>(sizeof(body)) - 1) n = static_cast<int>(sizeof(body)) - 1;
    body[n] = '\0';

    std::string text(body);
    flatten(text);

    SYSTEMTIME t;
    GetLocalTime(&t);
    char head[64];
    int h = _snprintf(head, sizeof(head), "%04u-%02u-%02u %02u:%02u:%02u.%03u %-5s ", t.wYear, t.wMonth, t.wDay,
                      t.wHour, t.wMinute, t.wSecond, t.wMilliseconds, level);
    std::string line(head, h > 0 ? static_cast<size_t>(h) : 0);
    line += text;
    line += "\r\n";

    EnterCriticalSection(&g_lock);
    if (g_file != INVALID_HANDLE_VALUE) {
        DWORD written = 0;
        WriteFile(g_file, line.data(), static_cast<DWORD>(line.size()), &written, nullptr);
    }
    LeaveCriticalSection(&g_lock);
}

void LogFile::close()
{
    if (!g_lockReady) return;
    EnterCriticalSection(&g_lock);
    if (g_file != INVALID_HANDLE_VALUE) { CloseHandle(g_file); g_file = INVALID_HANDLE_VALUE; }
    LeaveCriticalSection(&g_lock);
}


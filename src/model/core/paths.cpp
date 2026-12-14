#include "model/core/paths.h"

namespace paths {

namespace {
HINSTANCE g_module = nullptr;

std::wstring folder()
{
    if (!g_module) return std::wstring();
    std::wstring buf(MAX_PATH, L'\0');
    for (;;) {
        DWORD n = GetModuleFileNameW(g_module, &buf[0], static_cast<DWORD>(buf.size()));
        if (n == 0) return std::wstring();
        if (n < buf.size()) { buf.resize(n); break; }
        if (buf.size() >= 32768) return std::wstring();
        buf.resize(buf.size() * 2);
    }
    size_t slash = buf.find_last_of(L"\\/");
    return slash == std::wstring::npos ? std::wstring() : buf.substr(0, slash + 1);
}
}  // namespace

void setModule(HINSTANCE module) { g_module = module; }

std::wstring beside(const wchar_t* fileName)
{
    std::wstring dir = folder();
    return dir.empty() ? std::wstring() : dir + fileName;
}

bool readFile(const std::wstring& path, size_t maxBytes, std::string& out)
{
    out.clear();
    if (path.empty()) return false;
    HANDLE f = CreateFileW(path.c_str(), GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE,
                           nullptr, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, nullptr);
    if (f == INVALID_HANDLE_VALUE) return false;
    LARGE_INTEGER size;
    bool ok = GetFileSizeEx(f, &size) && size.QuadPart >= 0 && static_cast<unsigned long long>(size.QuadPart) <= maxBytes;
    if (ok) {
        out.resize(static_cast<size_t>(size.QuadPart));
        size_t done = 0;
        while (ok && done < out.size()) {
            DWORD want = static_cast<DWORD>(out.size() - done > (1u << 20) ? (1u << 20) : out.size() - done);
            DWORD got = 0;
            ok = ReadFile(f, &out[done], want, &got, nullptr) && got > 0;
            done += got;
        }
    }
    CloseHandle(f);
    if (!ok) out.clear();
    return ok;
}

bool writeNew(const std::wstring& path, const std::string& content)
{
    if (path.empty()) return false;
    HANDLE f = CreateFileW(path.c_str(), GENERIC_WRITE, 0, nullptr, CREATE_NEW, FILE_ATTRIBUTE_NORMAL, nullptr);
    if (f == INVALID_HANDLE_VALUE) return false;
    DWORD wrote = 0;
    bool ok = WriteFile(f, content.data(), static_cast<DWORD>(content.size()), &wrote, nullptr) && wrote == content.size();
    CloseHandle(f);
    if (!ok) DeleteFileW(path.c_str());
    return ok;
}

}  // namespace paths

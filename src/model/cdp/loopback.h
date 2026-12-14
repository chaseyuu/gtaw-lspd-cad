#pragma once

#include <windows.h>
#include <winhttp.h>
#include <string>

// WinHTTP client for the DevTools endpoint on this machine. Non-loopback hosts are refused and
// the system proxy is bypassed.
namespace loopback {

// Plain HTTP GET; succeeds only with status 200.
bool get(const std::wstring& host, int port, const std::wstring& path, std::string& body, std::string& err);

// WebSocket carrying text messages.
class Channel {
public:
    Channel() = default;
    ~Channel() { shut(); }
    Channel(const Channel&) = delete;
    Channel& operator=(const Channel&) = delete;

    bool open(const std::wstring& host, int port, const std::wstring& path, std::string& err);
    bool write(const std::string& text, std::string& err);
    bool read(std::string& text, std::string& err);   // blocks for one whole message
    void shut();
    bool live() const { return socket_ != nullptr; }

private:
    HINTERNET session_ = nullptr;
    HINTERNET server_ = nullptr;
    HINTERNET socket_ = nullptr;
};

}  // namespace loopback

#include "model/cdp/loopback.h"

#include <cstdio>

namespace loopback {
namespace {

constexpr int kResolveMs = 2000;
constexpr int kConnectMs = 2000;
constexpr int kSendMs = 3000;
constexpr int kReceiveMs = 8000;
constexpr size_t kMaxBody = 1024 * 1024;
constexpr size_t kMaxMessage = 8 * 1024 * 1024;

std::string failure(const char* what, DWORD code)
{
    char buf[96];
    std::snprintf(buf, sizeof(buf), "%s (error %lu)", what, static_cast<unsigned long>(code));
    return buf;
}

bool isLoopback(const std::wstring& host)
{
    if (host == L"localhost" || host == L"::1" || host == L"[::1]") return true;
    if (host.rfind(L"127.", 0) != 0) return false;
    for (wchar_t c : host)
        if (!((c >= L'0' && c <= L'9') || c == L'.')) return false;
    return true;
}

void closeHandle(HINTERNET& h)
{
    if (h) { WinHttpCloseHandle(h); h = nullptr; }
}

// Opens a session without proxy and a connection to host:port with short timeouts.
bool openConnection(const std::wstring& host, int port, HINTERNET& session, HINTERNET& connection, std::string& err)
{
    if (!isLoopback(host)) { err = "refusing non-loopback host"; return false; }
    if (port < 1 || port > 65535) { err = "invalid port"; return false; }
    session = WinHttpOpen(L"gtaw-lspd-cad", WINHTTP_ACCESS_TYPE_NO_PROXY, WINHTTP_NO_PROXY_NAME,
                          WINHTTP_NO_PROXY_BYPASS, 0);
    if (!session) { err = failure("WinHttpOpen failed", GetLastError()); return false; }
    WinHttpSetTimeouts(session, kResolveMs, kConnectMs, kSendMs, kReceiveMs);
    connection = WinHttpConnect(session, host.c_str(), static_cast<INTERNET_PORT>(port), 0);
    if (!connection) {
        err = failure("WinHttpConnect failed", GetLastError());
        closeHandle(session);
        return false;
    }
    return true;
}

bool statusIs(HINTERNET request, DWORD expected, std::string& err)
{
    DWORD status = 0, size = sizeof(status);
    if (!WinHttpQueryHeaders(request, WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER,
                             WINHTTP_HEADER_NAME_BY_INDEX, &status, &size, WINHTTP_NO_HEADER_INDEX)) {
        err = failure("no HTTP status", GetLastError());
        return false;
    }
    if (status != expected) {
        char buf[48];
        std::snprintf(buf, sizeof(buf), "HTTP status %lu", static_cast<unsigned long>(status));
        err = buf;
        return false;
    }
    return true;
}

}  // namespace

bool get(const std::wstring& host, int port, const std::wstring& path, std::string& body, std::string& err)
{
    body.clear();
    HINTERNET session = nullptr, connection = nullptr, request = nullptr;
    if (!openConnection(host, port, session, connection, err)) return false;

    bool ok = false;
    request = WinHttpOpenRequest(connection, L"GET", path.c_str(), nullptr, WINHTTP_NO_REFERER,
                                 WINHTTP_DEFAULT_ACCEPT_TYPES, 0);
    if (!request) {
        err = failure("WinHttpOpenRequest failed", GetLastError());
    } else if (!WinHttpSendRequest(request, WINHTTP_NO_ADDITIONAL_HEADERS, 0, WINHTTP_NO_REQUEST_DATA, 0, 0, 0) ||
               !WinHttpReceiveResponse(request, nullptr)) {
        err = failure("request failed", GetLastError());
    } else if (statusIs(request, 200, err)) {
        ok = true;
        for (;;) {
            DWORD avail = 0;
            if (!WinHttpQueryDataAvailable(request, &avail)) { err = failure("read failed", GetLastError()); ok = false; break; }
            if (avail == 0) break;
            if (body.size() + avail > kMaxBody) { err = "response too large"; ok = false; break; }
            size_t at = body.size();
            body.resize(at + avail);
            DWORD got = 0;
            if (!WinHttpReadData(request, &body[at], avail, &got)) { err = failure("read failed", GetLastError()); ok = false; break; }
            body.resize(at + got);
        }
    }
    closeHandle(request);
    closeHandle(connection);
    closeHandle(session);
    if (!ok) body.clear();
    return ok;
}

bool Channel::open(const std::wstring& host, int port, const std::wstring& path, std::string& err)
{
    shut();
    if (!openConnection(host, port, session_, server_, err)) return false;

    HINTERNET request = WinHttpOpenRequest(server_, L"GET", path.c_str(), nullptr, WINHTTP_NO_REFERER,
                                           WINHTTP_DEFAULT_ACCEPT_TYPES, 0);
    if (!request) { err = failure("WinHttpOpenRequest failed", GetLastError()); shut(); return false; }

    bool ok = false;
    if (!WinHttpSetOption(request, WINHTTP_OPTION_UPGRADE_TO_WEB_SOCKET, nullptr, 0)) {
        err = failure("websocket upgrade not available", GetLastError());
    } else if (!WinHttpSendRequest(request, WINHTTP_NO_ADDITIONAL_HEADERS, 0, WINHTTP_NO_REQUEST_DATA, 0, 0, 0) ||
               !WinHttpReceiveResponse(request, nullptr)) {
        err = failure("handshake failed", GetLastError());
    } else if (statusIs(request, 101, err)) {
        socket_ = WinHttpWebSocketCompleteUpgrade(request, 0);
        if (socket_) ok = true;
        else err = failure("upgrade failed", GetLastError());
    }
    closeHandle(request);   // the socket handle outlives the request handle
    if (!ok) shut();
    return ok;
}

bool Channel::write(const std::string& text, std::string& err)
{
    if (!socket_) { err = "not connected"; return false; }
    DWORD rc = WinHttpWebSocketSend(socket_, WINHTTP_WEB_SOCKET_UTF8_MESSAGE_BUFFER_TYPE,
                                    const_cast<char*>(text.data()), static_cast<DWORD>(text.size()));
    if (rc != ERROR_SUCCESS) { err = failure("send failed", rc); return false; }
    return true;
}

bool Channel::read(std::string& message, std::string& err)
{
    message.clear();
    if (!socket_) { err = "not connected"; return false; }
    char chunk[16 * 1024];
    for (;;) {
        DWORD got = 0;
        WINHTTP_WEB_SOCKET_BUFFER_TYPE type;
        DWORD rc = WinHttpWebSocketReceive(socket_, chunk, sizeof(chunk), &got, &type);
        if (rc != ERROR_SUCCESS) { err = failure("receive failed", rc); return false; }
        if (type == WINHTTP_WEB_SOCKET_CLOSE_BUFFER_TYPE) { err = "closed by the peer"; return false; }
        if (type == WINHTTP_WEB_SOCKET_BINARY_MESSAGE_BUFFER_TYPE ||
            type == WINHTTP_WEB_SOCKET_BINARY_FRAGMENT_BUFFER_TYPE) { err = "unexpected binary frame"; return false; }
        if (message.size() + got > kMaxMessage) { err = "message too large"; return false; }
        message.append(chunk, got);
        if (type == WINHTTP_WEB_SOCKET_UTF8_MESSAGE_BUFFER_TYPE) return true;
    }
}

void Channel::shut()
{
    if (socket_) WinHttpWebSocketShutdown(socket_, WINHTTP_WEB_SOCKET_SUCCESS_CLOSE_STATUS, nullptr, 0);
    closeHandle(socket_);
    closeHandle(server_);
    closeHandle(session_);
}

}  // namespace loopback

#include "app/cad_injector.h"

#include "config/settings.h"
#include "model/cdp/loopback.h"
#include "model/cdp/message.h"
#include "model/core/ini_values.h"
#include "model/core/log_file.h"
#include "model/core/paths.h"
#include "model/core/text.h"
#include "model/payload.h"

#include <cstdint>
#include <cstdio>
#include <string>

namespace {

// Developer build (DEV=1 tools/build-mingw.sh): read the page files from gtaw-lspd-cad-web\ instead of
// the copy built into the .asi. Release builds always use the built-in copy.
#ifdef CAD_DEV_BUILD
constexpr bool kDev = true;
#else
constexpr bool kDev = false;
#endif

const int kDebugPort = 13172;
const char* kRootPage = "nui://game/ui/root.html";
const char* kCadFrameUrl = "https://cfx-nui-client/web/";
const size_t kMaxWebFile = 2 * 1024 * 1024;
const DWORD kBeatMs = 500;
const DWORD kRetryMs = 2000;
const ULONGLONG kSettingsMs = 2000;

// Asked on every heartbeat: the installed key (empty when nothing is installed), a newline, then
// the page's queued log lines.
const char* kProbe =
    "(function(){var c=window.__c1;return c?(c.hash||'')+'\\n'+((c.drain&&c.drain())||''):''})()";

HANDLE g_stopEvent = nullptr;

bool waitOrStop(DWORD ms) { return WaitForSingleObject(g_stopEvent, ms) == WAIT_TIMEOUT; }

bool loopbackHost(const std::string& host)
{
    if (host == "localhost" || host == "::1" || host == "[::1]") return true;
    if (host.compare(0, 4, "127.") != 0) return false;
    for (char c : host)
        if (!((c >= '0' && c <= '9') || c == '.')) return false;
    return true;
}

// Splits the ws:// address the debugger advertises. It comes from the debugger's own reply, so
// it is validated like any other input.
bool splitSocketUrl(const std::string& url, std::wstring& host, int& port, std::wstring& path, std::string& err)
{
    const std::string scheme = "ws://";
    if (url.compare(0, scheme.size(), scheme) != 0) { err = "not a ws:// address"; return false; }
    const size_t slash = url.find('/', scheme.size());
    const std::string authority = url.substr(scheme.size(), slash == std::string::npos ? std::string::npos : slash - scheme.size());
    const size_t colon = authority.rfind(':');
    if (colon == std::string::npos) { err = "no port in debugger address"; return false; }
    const std::string name = text::lower(authority.substr(0, colon));
    if (!loopbackHost(name)) { err = "refusing non-loopback endpoint: " + name; return false; }
    port = ini::toInt(authority.substr(colon + 1), -1, 1, 65535);
    if (port < 0) { err = "bad port in debugger address"; return false; }
    host = text::toWide(name);
    path = text::toWide(slash == std::string::npos ? "/" : url.substr(slash));
    return true;
}

// Depth-first search of Page.getFrameTree for the frame that hosts the CAD.
std::string findCadFrame(const msg::Node& node)
{
    const msg::Node* frame = node.get("frame");
    if (frame && frame->textOf("url").compare(0, std::string(kCadFrameUrl).size(), kCadFrameUrl) == 0)
        return frame->textOf("id");
    const msg::Node* children = node.get("childFrames");
    if (children && children->isList())
        for (const msg::Node& child : children->list) {
            std::string id = findCadFrame(child);
            if (!id.empty()) return id;
        }
    return std::string();
}

uint32_t checksum(const std::string& a, const std::string& b)
{
    uint32_t h = 2166136261u;
    auto mix = [&h](const std::string& s) { for (unsigned char c : s) { h ^= c; h *= 16777619u; } };
    mix(a);
    h ^= 0xff; h *= 16777619u;
    mix(b);
    return h;
}

// Page script and stylesheet. The copy built into the .asi is used, except in a developer build, where
// the files in gtaw-lspd-cad-web\ are read on every heartbeat so edits show up without a rebuild.
struct WebFiles {
    std::string js, css, id;

    void refresh(bool dev)
    {
        if (dev) {
            std::string j, c;
            if (paths::readFile(paths::beside(L"gtaw-lspd-cad-web\\c1.js"), kMaxWebFile, j) &&
                paths::readFile(paths::beside(L"gtaw-lspd-cad-web\\c1.css"), kMaxWebFile, c)) {
                js.swap(j);
                css.swap(c);
                setId('d');
                return;
            }
        }
        if (!id.empty() && id[0] == 'e') return;
        js.assign(reinterpret_cast<const char*>(payload::kJs), payload::kJsLen);
        css.assign(reinterpret_cast<const char*>(payload::kCss), payload::kCssLen);
        setId('e');
    }

private:
    void setId(char source)
    {
        char buf[16];
        std::snprintf(buf, sizeof buf, "%c%08x", source, static_cast<unsigned>(checksum(js, css)));
        id = buf;
    }
};

// One WebSocket to the root page target and the request/reply bookkeeping on top of it. No
// protocol domain is enabled, so the only unsolicited traffic is rare and gets skipped.
class DevTools {
public:
    bool open(std::string& err)
    {
        close();
        std::string listing;
        if (!loopback::get(L"127.0.0.1", kDebugPort, L"/json", listing, err)) return false;
        msg::Node targets;
        if (!msg::parse(listing, targets, err)) return false;
        if (!targets.isList()) { err = "/json is not a list"; return false; }
        std::string address;
        for (const msg::Node& t : targets.list)
            if (t.textOf("url") == kRootPage) { address = t.textOf("webSocketDebuggerUrl"); break; }
        if (address.empty()) { err = "root UI target not listed"; return false; }
        std::wstring host, path;
        int port = 0;
        return splitSocketUrl(address, host, port, path, err) && channel_.open(host, port, path, err);
    }

    bool live() const { return channel_.live(); }
    void close() { channel_.shut(); lastId_ = 0; }

    bool request(const char* method, const std::string& params, msg::Node& result, std::string& err)
    {
        if (!channel_.live()) { err = "not connected"; return false; }
        const int id = ++lastId_;
        std::string line = "{\"id\":" + std::to_string(id) + ",\"method\":" + msg::encode(method) + ",\"params\":" + params + "}";
        if (!channel_.write(line, err)) return false;
        for (int budget = 4096; budget > 0; --budget) {
            std::string raw, ignored;
            if (!channel_.read(raw, err)) return false;
            msg::Node reply;
            int replyId = 0;
            const msg::Node* idNode = nullptr;
            if (!msg::parse(raw, reply, ignored) || !(idNode = reply.get("id")) || !idNode->toInt(replyId) || replyId != id)
                continue;
            if (const msg::Node* failure = reply.get("error")) {
                err = std::string(method) + ": " + failure->textOf("message");
                return false;
            }
            const msg::Node* body = reply.get("result");
            if (!body) { err = std::string(method) + ": no result"; return false; }
            result = *body;
            return true;
        }
        err = std::string(method) + ": no reply";
        return false;
    }

    // Runs expr in the given context and returns its string value (empty for anything else).
    bool evaluate(int context, const std::string& expr, std::string& value, std::string& err)
    {
        const std::string params = "{\"expression\":" + msg::encode(expr) + ",\"contextId\":" + std::to_string(context) +
                                   ",\"returnByValue\":true,\"silent\":true}";
        msg::Node result;
        if (!request("Runtime.evaluate", params, result, err)) return false;
        if (const msg::Node* thrown = result.get("exceptionDetails")) {
            const msg::Node* exception = thrown->get("exception");
            err = "script threw: " + thrown->textOf("text") + (exception ? " " + exception->textOf("description") : "");
            return false;
        }
        const msg::Node* remote = result.get("result");
        const msg::Node* v = remote ? remote->get("value") : nullptr;
        value = v && v->isText() ? v->text : std::string();
        return true;
    }

private:
    loopback::Channel channel_;
    int lastId_ = 0;
};

class Worker {
public:
    void run()
    {
        LogFile::open();
        LOG_INFO("waiting for the interface on 127.0.0.1:%d", kDebugPort);
        createSettingsFile();
        Settings cfg = loadSettings();
        ULONGLONG settingsDue = 0;
        std::string lastWait;
        do {
            const ULONGLONG now = GetTickCount64();
            if (now >= settingsDue) {
                Settings fresh = loadSettings();
                if (fresh.enabled != cfg.enabled || fresh.mode != cfg.mode || fresh.lang != cfg.lang)
                    LOG_INFO("settings: enabled=%d mode=%s lang=%s", fresh.enabled, fresh.mode.c_str(), fresh.lang.c_str());
                cfg = fresh;
                settingsDue = now + kSettingsMs;
            }
            web_.refresh(kDev);

            std::string err;
            if (!devtools_.live()) {
                if (!devtools_.open(err)) {
                    if (err != lastWait) { LOG_INFO("waiting: %s", err.c_str()); lastWait = err; }
                    continue;
                }
                LOG_INFO("attached");
                lastWait.clear();
            }
            if (!beat(cfg, err)) {
                LOG_INFO("lost the interface (%s)", err.c_str());
                devtools_.close();
                world_ = 0;
                frameState_.clear();
                continue;
            }
        } while (waitOrStop(devtools_.live() ? kBeatMs : kRetryMs));
        devtools_.close();
        LOG_INFO("stopping");
        LogFile::close();
    }

private:
    DevTools devtools_;
    WebFiles web_;
    int world_ = 0;            // isolated world in the CAD frame, 0 when unknown
    std::string frameState_;   // last logged frame state, to log changes only
    std::string failedKey_;    // install that threw; not retried until something changes

    // Returns false only when the connection itself is gone.
    bool beat(const Settings& cfg, std::string& err)
    {
        std::string probed, ignored;
        // Fast path: one evaluate in the known world. It fails at once if the CAD frame was
        // reloaded or closed, and the frame is then looked up again in the same heartbeat.
        if (world_ && devtools_.evaluate(world_, kProbe, probed, ignored)) {
            sync(cfg, probed);
            return true;
        }
        world_ = 0;

        msg::Node tree;
        if (!devtools_.request("Page.getFrameTree", "{}", tree, err)) return false;
        const msg::Node* root = tree.get("frameTree");
        if (!root) { err = "no frameTree"; return false; }
        const std::string frame = findCadFrame(*root);
        noteFrame(frame.empty() ? "cad frame not present" : "cad frame present");
        if (frame.empty()) return true;

        msg::Node world;
        const std::string params = "{\"frameId\":" + msg::encode(frame) + ",\"worldName\":\"gtaw-lspd-cad\"}";
        if (!devtools_.request("Page.createIsolatedWorld", params, world, ignored)) return true;
        const msg::Node* id = world.get("executionContextId");
        int context = 0;
        if (!id || !id->toInt(context) || context == 0) return true;
        if (!devtools_.evaluate(context, kProbe, probed, ignored)) return true;
        world_ = context;
        sync(cfg, probed);
        return true;
    }

    // Installs, reinstalls or removes the page script so it matches the settings.
    void sync(const Settings& cfg, const std::string& probed)
    {
        const size_t nl = probed.find('\n');
        const std::string installed = probed.substr(0, nl);
        if (nl != std::string::npos) writePageLog(probed.substr(nl + 1));

        std::string reply, err;
        if (!cfg.enabled) {
            if (installed.empty()) return;
            devtools_.evaluate(world_, "__c1.uninstall('off');__c1.hash='';'ok'", reply, err);
            LOG_INFO("disabled: skin removed");
            pullPageLog();
            return;
        }
        // The key covers the files and the options baked into them, so a change of mode or lang
        // also reinstalls.
        const std::string key = web_.id + "|" + cfg.mode + "|" + cfg.lang;
        if (installed == key || key == failedKey_) return;
        const std::string expr = "var __C1_OPTS={mode:" + msg::encode(cfg.mode) + ",lang:" + msg::encode(cfg.lang) + "};\n" +
                                 web_.js +
                                 "\n;__c1.hash=" + msg::encode(key) + ";__c1.install(" + msg::encode(web_.css) + ");";
        if (devtools_.evaluate(world_, expr, reply, err)) {
            LOG_INFO("installed %s: %s", key.c_str(), reply.c_str());
            failedKey_.clear();
        } else {
            LOG_ERR("install of %s failed, not retrying it: %s", key.c_str(), err.c_str());
            failedKey_ = key;
        }
        pullPageLog();
    }

    void noteFrame(const char* state)
    {
        if (frameState_ != state) { LOG_INFO("%s", state); frameState_ = state; }
    }

    void pullPageLog()
    {
        std::string lines, err;
        if (devtools_.evaluate(world_, "(window.__c1&&__c1.drain&&__c1.drain())||''", lines, err)) writePageLog(lines);
    }

    static void writePageLog(const std::string& lines)
    {
        for (const std::string& line : text::split(lines, '\n'))
            if (!line.empty()) LOG_INFO("page: %s", line.c_str());
    }
};

DWORD WINAPI workerMain(LPVOID)
{
    Worker().run();
    return 0;
}

}  // namespace

bool CadInjector::launch(HINSTANCE module)
{
    paths::setModule(module);
    if (!g_stopEvent) g_stopEvent = CreateEventW(nullptr, TRUE, FALSE, nullptr);
    if (!g_stopEvent) return false;
    HANDLE thread = CreateThread(nullptr, 0, workerMain, nullptr, 0, nullptr);
    if (!thread) return false;
    CloseHandle(thread);
    return true;
}

void CadInjector::halt()
{
    if (g_stopEvent) SetEvent(g_stopEvent);
}

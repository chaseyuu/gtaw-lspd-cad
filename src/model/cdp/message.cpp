#include "model/cdp/message.h"

#include <charconv>
#include <cmath>
#include <cstdint>
#include <cstring>

namespace msg {
namespace {

constexpr size_t kMaxInput = 16u * 1024u * 1024u;
constexpr int kMaxDepth = 64;

void appendUtf8(std::string& out, uint32_t cp)
{
    if (cp < 0x80) {
        out += static_cast<char>(cp);
    } else if (cp < 0x800) {
        out += static_cast<char>(0xC0 | (cp >> 6));
        out += static_cast<char>(0x80 | (cp & 0x3F));
    } else if (cp < 0x10000) {
        out += static_cast<char>(0xE0 | (cp >> 12));
        out += static_cast<char>(0x80 | ((cp >> 6) & 0x3F));
        out += static_cast<char>(0x80 | (cp & 0x3F));
    } else {
        out += static_cast<char>(0xF0 | (cp >> 18));
        out += static_cast<char>(0x80 | ((cp >> 12) & 0x3F));
        out += static_cast<char>(0x80 | ((cp >> 6) & 0x3F));
        out += static_cast<char>(0x80 | (cp & 0x3F));
    }
}

class Reader {
public:
    Reader(const char* b, const char* e) : cur_(b), end_(e) {}

    bool document(Node& out, std::string& err)
    {
        skipSpace();
        if (!value(out, 0)) { err = err_; return false; }
        skipSpace();
        if (cur_ != end_) { err = fail("unexpected data after the document"); return false; }
        return true;
    }

private:
    const char* cur_;
    const char* end_;
    std::string err_;

    std::string fail(const char* what)
    {
        if (err_.empty()) err_ = what;
        return err_;
    }
    bool bad(const char* what) { fail(what); return false; }

    void skipSpace()
    {
        while (cur_ != end_ && (*cur_ == ' ' || *cur_ == '\t' || *cur_ == '\n' || *cur_ == '\r')) ++cur_;
    }

    bool literal(const char* word)
    {
        size_t n = std::strlen(word);
        if (static_cast<size_t>(end_ - cur_) < n || std::memcmp(cur_, word, n) != 0) return false;
        cur_ += n;
        return true;
    }

    bool value(Node& v, int depth)
    {
        if (depth > kMaxDepth) return bad("nesting too deep");
        if (cur_ == end_) return bad("unexpected end of input");
        switch (*cur_) {
        case '{': return object(v, depth);
        case '[': return array(v, depth);
        case '"': v.kind = Kind::Text; return quoted(v.text);
        case 't': if (!literal("true"))  return bad("bad literal"); v.kind = Kind::Bool; v.flag = true;  return true;
        case 'f': if (!literal("false")) return bad("bad literal"); v.kind = Kind::Bool; v.flag = false; return true;
        case 'n': if (!literal("null"))  return bad("bad literal"); v.kind = Kind::Null; return true;
        default:  return number(v);
        }
    }

    bool array(Node& v, int depth)
    {
        v.kind = Kind::List;
        ++cur_;
        skipSpace();
        if (cur_ != end_ && *cur_ == ']') { ++cur_; return true; }
        for (;;) {
            v.list.emplace_back();
            skipSpace();
            if (!value(v.list.back(), depth + 1)) return false;
            skipSpace();
            if (cur_ == end_) return bad("unterminated array");
            if (*cur_ == ',') { ++cur_; continue; }
            if (*cur_ == ']') { ++cur_; return true; }
            return bad("expected , or ] in array");
        }
    }

    bool object(Node& v, int depth)
    {
        v.kind = Kind::Map;
        ++cur_;
        skipSpace();
        if (cur_ != end_ && *cur_ == '}') { ++cur_; return true; }
        for (;;) {
            skipSpace();
            if (cur_ == end_ || *cur_ != '"') return bad("expected a string key");
            std::string key;
            if (!quoted(key)) return false;
            skipSpace();
            if (cur_ == end_ || *cur_ != ':') return bad("expected : after key");
            ++cur_;
            skipSpace();
            v.map.emplace_back(std::move(key), Node());
            if (!value(v.map.back().second, depth + 1)) return false;
            skipSpace();
            if (cur_ == end_) return bad("unterminated object");
            if (*cur_ == ',') { ++cur_; continue; }
            if (*cur_ == '}') { ++cur_; return true; }
            return bad("expected , or } in object");
        }
    }

    bool hex4(uint32_t& out)
    {
        if (end_ - cur_ < 4) return false;
        uint32_t r = 0;
        for (int i = 0; i < 4; ++i) {
            char c = *cur_++;
            r <<= 4;
            if (c >= '0' && c <= '9') r |= c - '0';
            else if (c >= 'a' && c <= 'f') r |= c - 'a' + 10;
            else if (c >= 'A' && c <= 'F') r |= c - 'A' + 10;
            else return false;
        }
        out = r;
        return true;
    }

    bool escape(std::string& out)
    {
        if (cur_ == end_) return bad("unterminated escape");
        char c = *cur_++;
        switch (c) {
        case '"': out += '"'; return true;
        case '\\': out += '\\'; return true;
        case '/': out += '/'; return true;
        case 'b': out += '\b'; return true;
        case 'f': out += '\f'; return true;
        case 'n': out += '\n'; return true;
        case 'r': out += '\r'; return true;
        case 't': out += '\t'; return true;
        case 'u': {
            uint32_t cp;
            if (!hex4(cp)) return bad("bad \\u escape");
            if (cp >= 0xD800 && cp <= 0xDBFF) {
                // A high surrogate only makes sense with a low one right behind it.
                uint32_t lo;
                if (end_ - cur_ >= 6 && cur_[0] == '\\' && cur_[1] == 'u') {
                    const char* save = cur_;
                    cur_ += 2;
                    if (hex4(lo) && lo >= 0xDC00 && lo <= 0xDFFF) {
                        appendUtf8(out, 0x10000 + ((cp - 0xD800) << 10) + (lo - 0xDC00));
                        return true;
                    }
                    cur_ = save;
                }
                appendUtf8(out, 0xFFFD);
            } else if (cp >= 0xDC00 && cp <= 0xDFFF) {
                appendUtf8(out, 0xFFFD);
            } else {
                appendUtf8(out, cp);
            }
            return true;
        }
        default: return bad("unknown escape");
        }
    }

    bool quoted(std::string& out)
    {
        ++cur_;  // opening quote
        out.clear();
        for (;;) {
            if (cur_ == end_) return bad("unterminated string");
            unsigned char c = static_cast<unsigned char>(*cur_++);
            if (c == '"') return true;
            if (c == '\\') { if (!escape(out)) return false; continue; }
            if (c < 0x20) return bad("control character in string");
            out += static_cast<char>(c);
        }
    }

    bool number(Node& v)
    {
        const char* start = cur_;
        const char* p = cur_;
        if (p != end_ && *p == '-') ++p;
        if (p == end_) return bad("bad number");
        if (*p == '0') {
            ++p;
        } else if (*p >= '1' && *p <= '9') {
            while (p != end_ && *p >= '0' && *p <= '9') ++p;
        } else {
            return bad("unexpected character");
        }
        if (p != end_ && *p == '.') {
            ++p;
            if (p == end_ || *p < '0' || *p > '9') return bad("bad fraction");
            while (p != end_ && *p >= '0' && *p <= '9') ++p;
        }
        if (p != end_ && (*p == 'e' || *p == 'E')) {
            ++p;
            if (p != end_ && (*p == '+' || *p == '-')) ++p;
            if (p == end_ || *p < '0' || *p > '9') return bad("bad exponent");
            while (p != end_ && *p >= '0' && *p <= '9') ++p;
        }
        double d = 0;
        auto r = std::from_chars(start, p, d);   // locale independent
        if (r.ec == std::errc::result_out_of_range || (r.ec == std::errc() && !std::isfinite(d))) return bad("number out of range");
        if (r.ec != std::errc() || r.ptr != p) return bad("bad number");
        v.kind = Kind::Number;
        v.number = d;
        cur_ = p;
        return true;
    }
};

// Length of the well-formed UTF-8 sequence at s[i], or 0 if there is none.
size_t validSequence(const std::string& s, size_t i)
{
    unsigned char c = static_cast<unsigned char>(s[i]);
    size_t n;
    uint32_t cp;
    if (c < 0x80) return 1;
    if (c >= 0xC2 && c <= 0xDF) { n = 2; cp = c & 0x1F; }
    else if (c >= 0xE0 && c <= 0xEF) { n = 3; cp = c & 0x0F; }
    else if (c >= 0xF0 && c <= 0xF4) { n = 4; cp = c & 0x07; }
    else return 0;
    if (i + n > s.size()) return 0;
    for (size_t k = 1; k < n; ++k) {
        unsigned char cc = static_cast<unsigned char>(s[i + k]);
        if ((cc & 0xC0) != 0x80) return 0;
        cp = (cp << 6) | (cc & 0x3F);
    }
    if ((n == 3 && cp < 0x800) || (n == 4 && cp < 0x10000) || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF)) return 0;
    return n;
}

}  // namespace

const Node* Node::get(const std::string& key) const
{
    if (kind != Kind::Map) return nullptr;
    for (const auto& entry : map)
        if (entry.first == key) return &entry.second;
    return nullptr;
}

std::string Node::textOf(const std::string& key) const
{
    const Node* n = get(key);
    return n && n->isText() ? n->text : std::string();
}

bool Node::toInt(int& out) const
{
    if (kind != Kind::Number || !(number >= -2147483648.0 && number <= 2147483647.0)) return false;
    int i = static_cast<int>(number);
    if (static_cast<double>(i) != number) return false;
    out = i;
    return true;
}

bool parse(const std::string& text, Node& out, std::string& err)
{
    out = Node();
    if (text.size() > kMaxInput) { err = "document too large"; return false; }
    Reader r(text.data(), text.data() + text.size());
    return r.document(out, err);
}

std::string encode(const std::string& s)
{
    static const char kHex[] = "0123456789abcdef";
    std::string out;
    out.reserve(s.size() + 2);
    out += '"';
    for (size_t i = 0; i < s.size();) {
        unsigned char c = static_cast<unsigned char>(s[i]);
        if (c < 0x80) {
            switch (c) {
            case '"': out += "\\\""; break;
            case '\\': out += "\\\\"; break;
            case '\b': out += "\\b"; break;
            case '\f': out += "\\f"; break;
            case '\n': out += "\\n"; break;
            case '\r': out += "\\r"; break;
            case '\t': out += "\\t"; break;
            default:
                if (c < 0x20 || c == 0x7F) {
                    out += "\\u00";
                    out += kHex[c >> 4];
                    out += kHex[c & 15];
                } else {
                    out += static_cast<char>(c);
                }
            }
            ++i;
            continue;
        }
        size_t n = validSequence(s, i);
        if (n == 0) { out += "\\ufffd"; ++i; continue; }
        if (n == 3 && c == 0xE2 && static_cast<unsigned char>(s[i + 1]) == 0x80 &&
            (static_cast<unsigned char>(s[i + 2]) & 0xFE) == 0xA8) {
            out += (static_cast<unsigned char>(s[i + 2]) == 0xA8) ? "\\u2028" : "\\u2029";
        } else {
            out.append(s, i, n);
        }
        i += n;
    }
    out += '"';
    return out;
}

}  // namespace msg

#include "model/core/ini_values.h"
#include "model/core/text.h"

#include <charconv>

namespace ini {

bool toBool(const std::string& raw, bool fallback)
{
    const std::string v = text::lower(text::trim(raw));
    if (v == "1" || v == "true" || v == "yes" || v == "on") return true;
    if (v == "0" || v == "false" || v == "no" || v == "off") return false;
    return fallback;
}

int toInt(const std::string& raw, int fallback, int min, int max)
{
    const std::string v = text::trim(raw);
    if (v.empty()) return fallback;
    const char* first = v.data() + (v[0] == '+' ? 1 : 0);
    const char* last = v.data() + v.size();
    int n = 0;
    auto r = std::from_chars(first, last, n);
    if (r.ec != std::errc() || r.ptr != last || n < min || n > max) return fallback;
    return n;
}

}  // namespace ini

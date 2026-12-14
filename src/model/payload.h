#pragma once
#include <cstddef>

// Page script and stylesheet compiled into the .asi; tools/embed.py generates the definitions.
namespace payload {
extern const unsigned char kJs[];
extern const size_t        kJsLen;
extern const unsigned char kCss[];
extern const size_t        kCssLen;
}

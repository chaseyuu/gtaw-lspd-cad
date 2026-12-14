#pragma once

#include <string>
#include <utility>
#include <vector>

// DevTools protocol messages: a strict JSON parser into a tree of nodes and a string encoder.
// Input arrives over a socket, so size and nesting depth are limited.
namespace msg {

enum class Kind { Null, Bool, Number, Text, List, Map };

struct Node {
    Kind kind = Kind::Null;
    bool flag = false;
    double number = 0.0;
    std::string text;
    std::vector<Node> list;
    std::vector<std::pair<std::string, Node>> map;   // keys in document order

    bool isText() const { return kind == Kind::Text; }
    bool isList() const { return kind == Kind::List; }

    const Node* get(const std::string& key) const;    // nullptr if absent or not a map
    std::string textOf(const std::string& key) const; // empty if absent or not text
    bool toInt(int& out) const;                       // integral number within int range only
};

bool parse(const std::string& in, Node& out, std::string& err);

// Quoted JSON string literal. Invalid UTF-8 becomes U+FFFD; U+2028/U+2029 are escaped so the
// result is also a valid JavaScript string literal.
std::string encode(const std::string& s);

}  // namespace msg

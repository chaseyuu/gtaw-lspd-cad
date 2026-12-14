// Unit test for the message parser/encoder, built with the host compiler. Build and run:
//   g++ -std=c++17 -I src src/model/cdp/message.cpp tests/native/message_test.cpp -o message_test && ./message_test
#include "model/cdp/message.h"
#include <cstdio>
static int f=0;
#define T(c) do{ if(!(c)){ std::printf("FAIL %d: %s\n",__LINE__,#c); ++f; } }while(0)
int main(){
 msg::Node v; std::string e;
 T(msg::parse("{\"a\":[1,2.5e1,-0,true,null,\"x\\u00e9\\ud83d\\ude00\"],\"b\":{\"c\":\"d\"}}",v,e));
 T(v.get("a")->list.size()==6); T(v.get("a")->list[1].number==25); T(v.get("a")->list[5].text=="x\xC3\xA9\xF0\x9F\x98\x80");
 T(v.get("b")->textOf("c")=="d"); int i; T(v.get("a")->list[0].toInt(i)&&i==1); T(!v.get("a")->list[1].toInt(i)||i==25);
 msg::Node big; T(msg::parse("3000000000",big,e)); T(!big.toInt(i));
 T(!msg::parse("{",v,e)); T(!msg::parse("[1,]",v,e)); T(!msg::parse("01",v,e)); T(!msg::parse("\"a\nb\"",v,e));
 T(!msg::parse("[] x",v,e)); T(!msg::parse("1e999",v,e)); T(!msg::parse("",v,e));
 std::string deep(100,'['); deep+=std::string(100,']'); T(!msg::parse(deep,v,e));
 std::string ok(60,'['); ok+=std::string(60,']'); T(msg::parse(ok,v,e));
 T(msg::parse("\"\\ud800x\"",v,e)&&v.text=="\xEF\xBF\xBD""x");
 T(msg::parse(" \t\n[ ] ",v,e));
 T(msg::encode("a\"b\\\n\x01")=="\"a\\\"b\\\\\\n\\u0001\"");
 T(msg::encode("\xE2\x80\xA8\xE2\x80\xA9")=="\"\\u2028\\u2029\"");
 T(msg::encode("\xff""a")=="\"\\ufffda\"");
 T(msg::encode("\xC3\xA9")=="\"\xC3\xA9\"");
 msg::Node r; T(msg::parse(msg::encode("t\xC3\xA9st\"\n\xE2\x80\xA8"),r,e)&&r.text=="t\xC3\xA9st\"\n\xE2\x80\xA8");
 std::printf("%d failures\n",f); return f;}

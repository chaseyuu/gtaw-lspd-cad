#pragma once

// gtaw-lspd-cad.log next to the .asi. Records attach, install and error events so a run can be
// checked without a debugger.
class LogFile {
public:
    static void open();
    static void write(const char* level, const char* fmt, ...);   // printf-style, thread-safe
    static void close();
};

#define LOG_INFO(...) LogFile::write("INFO", __VA_ARGS__)
#define LOG_WARN(...) LogFile::write("WARN", __VA_ARGS__)
#define LOG_ERR(...)  LogFile::write("ERROR", __VA_ARGS__)

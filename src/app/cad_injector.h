#pragma once

#include <windows.h>

// Runs the plugin on one background thread: connects to FiveM's DevTools endpoint on loopback,
// finds the CAD frame and evaluates the page script there in an isolated world. Nothing in the
// game process is hooked or patched.
class CadInjector {
public:
    static bool launch(HINSTANCE module);   // from DllMain: starts the thread, does no other work
    static void halt();                     // signals the thread to finish; never waits
};

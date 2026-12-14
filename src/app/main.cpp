#include "app/cad_injector.h"

BOOL WINAPI DllMain(HINSTANCE module, DWORD reason, LPVOID)
{
    switch (reason) {
    case DLL_PROCESS_ATTACH:
        DisableThreadLibraryCalls(module);
        CadInjector::launch(module);
        break;
    case DLL_PROCESS_DETACH:
        CadInjector::halt();   // waiting here, under the loader lock, could hang the game on exit
        break;
    }
    return TRUE;
}

@echo off
set "ARGS="
if /i "%~1"=="dev" set "ARGS=-Dev"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" %ARGS%
pause

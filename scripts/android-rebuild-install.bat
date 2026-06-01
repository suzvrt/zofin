@echo off
setlocal EnableExtensions
cd /d "%~dp0.."

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0android-rebuild-install.ps1"
exit /b %ERRORLEVEL%

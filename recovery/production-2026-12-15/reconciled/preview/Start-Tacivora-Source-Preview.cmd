@echo off
cd /d "%~dp0"
if not exist "Preview.mjs" (echo Extract all files from the ZIP first.& pause & exit /b 1)
node "%~dp0Preview.mjs"
pause

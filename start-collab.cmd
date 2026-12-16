@echo off
rem Claude x Codex: double-click to open the launcher page
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Please install Node.js 20 or newer from https://nodejs.org/ and try again.
  pause
  exit /b 1
)
node collab.mjs ui
pause

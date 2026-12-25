@echo off
cd /d "%~dp0"
title Red Recon
where node >nul 2>nul || (echo Node.js belum terpasang. Unduh di https://nodejs.org lalu jalankan lagi. & pause & exit /b 1)
if not exist node_modules call npm install
node server.js
pause

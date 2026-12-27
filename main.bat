@echo off
cd /d "%~dp0"
title Red Recon
where node >nul 2>nul || (echo Node.js is not installed. Get it from https://nodejs.org, then run this again. & pause & exit /b 1)
if not exist node_modules call npm install
node server.js
pause

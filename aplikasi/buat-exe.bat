@echo off
cd /d "%~dp0.."
title Merakit Red Recon.exe dan installernya
node aplikasi/buat-exe.mjs && node aplikasi/buat-installer.mjs
pause

@echo off
chcp 65001 >nul
title HSG Online Judge Server (C++17)
cd /d "%~dp0"
echo Dang khoi dong HSG Online Judge tai http://localhost:3456 ...
start "" http://localhost:3456
node server.js
pause

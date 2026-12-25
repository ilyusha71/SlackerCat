@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动【猫猫大陆】本地服务...
start "" "http://localhost:3000"
node server.js
pause
@echo off
setlocal EnableExtensions DisableDelayedExpansion
title Namentum
set "START=%~dp0namentum\app\start_namentum.cjs"
if not exist "%START%" goto notextracted
set "NODE=node.exe"
where node.exe >nul 2>nul
if not errorlevel 1 goto run
set "NODE=%ProgramFiles%\nodejs\node.exe"
if exist "%NODE%" goto run
echo Namentum needs Node.js, a free program that is not on this computer yet.
echo Install it from https://nodejs.org, then double-click Start Namentum again.
goto wait
:run
"%NODE%" "%START%"
set "CODE=%ERRORLEVEL%"
if "%CODE%"=="0" exit /b 0
if "%CODE%"=="3" goto wait
echo Namentum could not start.
echo Install the newest Node.js from https://nodejs.org, then double-click Start Namentum again.
goto wait
:notextracted
echo Namentum is still inside the zip file.
echo Right-click the zip file, choose Extract All, then double-click Start Namentum in the new folder.
:wait
echo.
echo Press any key to close this window.
pause >nul
exit /b 1

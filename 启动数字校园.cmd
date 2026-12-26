@echo off
setlocal
title ECNU Virtual Campus
cd /d "%~dp0"
if not exist "dist\index.html" goto missing
if not defined ECNU_PORT set "ECNU_PORT=5188"
echo ECNU Virtual Campus
echo http://127.0.0.1:%ECNU_PORT%/
echo Keep this window open while exploring. Press Ctrl+C to stop.
set "AUTOOPEN=--open"
if /i "%~1"=="--no-open" set "AUTOOPEN="
where.exe node.exe >nul 2>nul
if errorlevel 1 goto python
node.exe -e "process.exit(parseInt(process.versions.node,10)>=18?0:1)" >nul 2>nul
if errorlevel 1 goto python
node.exe "scripts\serve.mjs" %AUTOOPEN%
if not errorlevel 1 exit /b 0
:python
where.exe python.exe >nul 2>nul
if errorlevel 1 goto py
python.exe -c "import sys;sys.exit(0 if sys.version_info >= (3,9) else 1)" >nul 2>nul
if errorlevel 1 goto py
python.exe "scripts\serve.py" %AUTOOPEN%
if not errorlevel 1 exit /b 0
:py
where.exe py.exe >nul 2>nul
if errorlevel 1 goto problem
py.exe -3 "scripts\serve.py" %AUTOOPEN%
if not errorlevel 1 exit /b 0
:problem
echo Please check that Node.js 18+ or Python 3.9+ is installed and this port is available.
pause
exit /b 1
:missing
echo Cannot find dist\index.html. Extract the whole folder first.
pause
exit /b 1

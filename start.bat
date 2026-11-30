@echo off
title Sports Club DBMS - Management Cockpit
echo ========================================================
echo   SPORTS CLUB MEMBERSHIP ^& TOURNAMENT DBMS SYSTEM
echo ========================================================
echo.
echo Checking Python and launching the SQLite web application...
echo.

set "PYTHON_CMD="
where python >nul 2>nul
if %errorlevel%==0 (
    set "PYTHON_CMD=python"
) else (
    where py >nul 2>nul
    if %errorlevel%==0 (
        set "PYTHON_CMD=py"
    )
)

if not defined PYTHON_CMD (
    echo [ERROR] Python is not installed or not in PATH.
    echo Please install Python 3.8+ to run the local server.
    pause
    exit /b 1
)

echo Using interpreter: %PYTHON_CMD%
%PYTHON_CMD% --version
echo.
echo Starting http://localhost:5000 ...
echo.

%PYTHON_CMD% "%~dp0backend\app.py"
pause

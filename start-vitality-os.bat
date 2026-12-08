@echo off
title Vitality-OS Smart Hospital Cloud
echo ============================================================
echo   VITALITY-OS: SMART HOSPITAL CLOUD & CLINICAL INTELLIGENCE
echo ============================================================
echo.

where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js is not installed on this computer!
    echo Please download and install Node.js (LTS version) from:
    echo https://nodejs.org/
    echo.
    echo After installing Node.js, double-click this file again.
    echo.
    pause
    exit /b 1
)

if not exist node_modules (
    echo [INFO] First-time setup detected. Installing hospital dependencies...
    echo This takes about 1-2 minutes. Please wait...
    echo.
    call npm install
    if %ERRORLEVEL% neq 0 (
        echo [ERROR] npm install encountered an error.
        pause
        exit /b 1
    )
)

echo.
echo [INFO] Starting Local SQLite Core Server (:4000) & Vitality-OS Portals (:3000) ...
echo  - Hospital Launchpad: http://localhost:3000/
echo  - Reception Sector:   http://localhost:3000/reception
echo  - Doctor Sector:      http://localhost:3000/doctor
echo  - Pharmacy Sector:    http://localhost:3000/pharmacy
echo  - Patient App:        http://localhost:3000/patient-portal-app/index.html
echo (Keep this window open while using the hospital portals)
echo.
call npm run dev -- --open
pause

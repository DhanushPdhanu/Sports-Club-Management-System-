# ========================================================
# SPORTS CLUB MEMBERSHIP AND TOURNAMENT DBMS SYSTEM
# One-Click PowerShell Launcher
# ========================================================

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host " SPORTS CLUB DBMS - MANAGEMENT COCKPIT & SQL STUDIO" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

$pythonCmd = Get-Command python -ErrorAction SilentlyContinue
if (-not $pythonCmd) {
    $pythonCmd = Get-Command py -ErrorAction SilentlyContinue
}

if (-not $pythonCmd) {
    Write-Host "[ERROR] Python is not installed or not in PATH." -ForegroundColor Red
    Write-Host "Please install Python 3.8+ to run the local server." -ForegroundColor Yellow
    exit 1
}

Write-Host "Using interpreter: $($pythonCmd.Source)" -ForegroundColor Green
& $pythonCmd.Source --version
Write-Host "[1/1] Launching Sports Club DBMS Web Application on http://localhost:5000..." -ForegroundColor Green
& $pythonCmd.Source "$PSScriptRoot\backend\app.py"

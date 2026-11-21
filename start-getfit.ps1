Write-Host "===================================================" -ForegroundColor Green
Write-Host "    STARTING GETFIT AI FITNESS PLATFORM" -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Green

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "`nLaunching Backend Server on http://localhost:5000..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\server'; npm.cmd start"

Write-Host "Launching Frontend Client on http://localhost:5173..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\client'; npm.cmd run dev"

Write-Host "`nGETFIT services launched! Open: http://localhost:5173`n" -ForegroundColor Green


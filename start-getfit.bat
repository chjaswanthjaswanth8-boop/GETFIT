@echo off
echo ===================================================
echo     STARTING GETFIT AI FITNESS PLATFORM
echo ===================================================
echo.
echo Launching Server on http://localhost:5000 ...
start "GETFIT Backend Server" cmd /k "cd /d %~dp0server && npm start"

echo Launching Frontend on http://localhost:5173 ...
start "GETFIT Frontend Client" cmd /k "cd /d %~dp0client && npm run dev"

echo.
echo GETFIT services launched successfully!
echo Open your browser to: http://localhost:5173
echo ===================================================
pause


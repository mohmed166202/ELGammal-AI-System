@echo off
echo Starting Inventory Management System...
echo.

echo Starting Backend Server...
cd src\backend
start "Backend Server" cmd /k "python -m app.main"
cd ..\..

echo.
echo Starting Frontend Server...
cd src\frontend
start "Frontend Server" cmd /k "npm run dev"
cd ..\..

echo.
echo Both servers are starting...
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000
echo.
echo Press any key to exit...
pause > nul

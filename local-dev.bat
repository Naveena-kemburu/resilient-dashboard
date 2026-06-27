@echo off
echo Starting Resilient Dashboard in local development mode...

start "Mock API" cmd /k "cd mock-api && npm install && npm start"
timeout /t 5

start "Frontend" cmd /k "cd frontend && npm install && npm start"

echo Services starting in separate windows...
echo Mock API: http://localhost:8080
echo Frontend: http://localhost:3000
echo.
echo Close the command windows to stop the services.

#!/bin/bash

# Start mock API in background
cd mock-api
npm install
npm start &
API_PID=$!
cd ..

# Wait for API to be ready
echo "Waiting for mock API to start..."
sleep 3

# Start frontend
cd frontend
npm install
npm start &
FRONTEND_PID=$!
cd ..

# Trap CTRL+C to kill both processes
trap "kill $API_PID $FRONTEND_PID; exit" INT

echo "Services started!"
echo "Mock API: http://localhost:8080"
echo "Frontend: http://localhost:3000"
echo ""
echo "Press CTRL+C to stop all services"

# Wait for both processes
wait

#!/bin/bash

echo "Starting Inventory Management System..."
echo

echo "Starting Backend Server..."
cd src/backend
python -m app.main &
BACKEND_PID=$!
cd ../..

echo
echo "Starting Frontend Server..."
cd src/frontend
npm run dev &
FRONTEND_PID=$!
cd ../..

echo
echo "Both servers are starting..."
echo "Backend: http://localhost:8000"
echo "Frontend: http://localhost:3000"
echo
echo "Press Ctrl+C to stop both servers"

# Function to cleanup background processes
cleanup() {
    echo "Stopping servers..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    exit
}

# Set trap to cleanup on script exit
trap cleanup SIGINT SIGTERM

# Wait for user to stop
wait

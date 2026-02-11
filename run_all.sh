#!/bin/bash
set -e

# Function to kill background processes on exit
cleanup() {
    echo ""
    echo "🛑 Shutting down services..."
    kill $BACKEND_PID 2>/dev/null || true
    kill $FRONTEND_PID 2>/dev/null || true
    # Don't kill Endee — it may have been running before us
    exit
}
trap cleanup SIGINT SIGTERM

echo "🚀 Starting ResearchMind Stack..."
echo ""

# 1. Check if Endee is already running
if curl -s http://localhost:8080/api/v1/index/list > /dev/null 2>&1; then
    echo "✅ Endee is already running on port 8080."
else
    echo "📦 Starting Endee Database..."
    # Try to start Endee in background
    if [ -f "./build/ndd-avx2" ] || [ -f "./build/ndd" ]; then
        NDD_DATA_DIR=./data ./build/ndd-avx2 > endee.log 2>&1 &
        ENDEE_PID=$!
        sleep 3
        if curl -s http://localhost:8080/api/v1/index/list > /dev/null 2>&1; then
            echo "✅ Endee started (PID: $ENDEE_PID)"
        else
            echo "⚠️  Endee may be starting slowly. Check endee.log."
        fi
    else
        echo "❌ No Endee binary found. Please build Endee first or start it manually."
        echo "   Continuing anyway — backend will report Endee as disconnected."
    fi
fi

# 2. Start Backend
echo "🐍 Starting FastAPI Backend on port 8000..."
if [ -d "venv" ]; then
    export PYTHONPATH=${PYTHONPATH:+$PYTHONPATH:}$(pwd)/backend
    ./venv/bin/uvicorn backend.main:app --host 0.0.0.0 --port 8000 > backend.log 2>&1 &
    BACKEND_PID=$!
    sleep 2
    echo "✅ Backend started (PID: $BACKEND_PID)"
else
    echo "❌ Python venv not found. Run: python3 -m venv venv && pip install -r backend/requirements.txt"
    exit 1
fi

# 3. Start Frontend
echo "⚛️  Starting React Frontend on port 5173..."
# Use local node if available
if [ -d "node_bin/bin" ]; then
    export PATH=$PWD/node_bin/bin:$PATH
fi

(cd frontend_app && npx vite --host --port 5173) > frontend.log 2>&1 &
FRONTEND_PID=$!
sleep 2
echo "✅ Frontend started (PID: $FRONTEND_PID)"

echo ""
echo "================================================"
echo "🎉 ResearchMind is live!"
echo ""
echo "    Frontend:  http://localhost:5173"
echo "    Backend:   http://localhost:8000"
echo "    Endee:     http://localhost:8080"
echo ""
echo "    Press Ctrl+C to stop all services."
echo "================================================"

# Keep script running
wait

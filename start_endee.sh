#!/bin/bash
set -e

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

echo "Starting ResearchMind Endee Instance..."

# 1. Try Docker First
if command_exists docker; then
    if docker info >/dev/null 2>&1; then
        echo "🐳 Docker found and running. Starting Endee via Docker..."
        
        # Check if container already exists
        if [ "$(docker ps -aq -f name=endee-researchmind)" ]; then
            if [ "$(docker ps -aq -f status=exited -f name=endee-researchmind)" ]; then
                echo "Container stopped, restarting..."
                docker start endee-researchmind
            else
                echo "Container already running."
            fi
        else
            echo "Creating and running new container..."
            # Check if image exists, if not build it (assuming avx2 for broad compatibility or check host)
            if ! docker image inspect endee-oss:latest >/dev/null 2>&1; then
                echo "Building Docker image (AVX2)..."
                docker build --ulimit nofile=100000:100000 --build-arg BUILD_ARCH=avx2 -t endee-oss:latest -f ./infra/Dockerfile .
            fi
            
            docker run -d \
              -p 8080:8080 \
              -v endee-data:/data \
              --name endee-researchmind \
              endee-oss:latest
        fi
        
        echo "✅ Endee is running on port 8080 (Docker)."
        exit 0
    else
        echo "⚠️  Docker command exists but daemon might not be running or accessible."
    fi
else
    echo "⚠️  Docker not found."
fi

# 2. Fallback to Local Binary
echo "🔄 Falling back to local binary..."

if [ -f "./build/ndd-avx2" ] || [ -f "./build/ndd" ]; then
    # Ensure run.sh is executable
    chmod +x ./run.sh
    
    echo "🚀 Starting Endee locally using run.sh..."
    # Run in background and save PID? Or just run in foreground?
    # For a helper script, maybe run in foreground or use a separate terminal?
    # The user might want to keep this terminal for other things. 
    # But usually start scripts might block or say "started".
    # Let's try to run it via run.sh in the background but warn user.
    
    # Actually, the user's verifying plan says "Start Endee".
    # I will just exec run.sh which usually runs in foreground.
    exec ./run.sh
else
    echo "❌ No local binary found in ./build/. Please build Endee first (see README) or install Docker."
    exit 1
fi

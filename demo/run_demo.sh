#!/bin/bash
set -e

# Change to the script's directory
cd "$(dirname "$0")"

echo "Checking Python environment..."

if ! command -v python3 &> /dev/null; then
    echo "Error: python3 could not be found."
    exit 1
fi

# Check for pip
if ! python3 -m pip --version &> /dev/null; then
    echo "pip not found. Attempting to bootstrap pip..."
    curl -sS https://bootstrap.pypa.io/get-pip.py -o get-pip.py
    python3 get-pip.py --user
    rm get-pip.py
    # Add user bin to PATH if not present
    export PATH="$HOME/.local/bin:$PATH"
fi

echo "Installing dependencies..."
python3 -m pip install -r requirements.txt

echo "Starting Semantic Search Demo..."
python3 -m streamlit run app.py

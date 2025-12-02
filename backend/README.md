# Backend

## Prerequisites

- Python 3.12+
- `uv` package manager

## Installation

1. Install `uv` if needed (e.g., via pip):
   ```bash
   pip install uv
   ```

2. Install dependencies and create virtual environment:
   ```bash
   uv sync
   ```

## Configuration

1. Copy the example environment file:
   ```bash
   cp backend_built/env.example .env
   ```
   (On Windows: `copy backend_built\env.example .env`)

2. Edit `.env` if needed:
   - `ALLOWED_ORIGINS`: Comma-separated list of frontend URLs.
     Default: `http://localhost:6222`
   - `BACKEND_PORT` / `PORT`: Port to run the server on.
     Default: `8000`

## Running

Start the development server:

```bash
uv run python main.py
```

The API will be available at `http://localhost:8000`.
Interactive documentation is at `http://localhost:8000/docs`.


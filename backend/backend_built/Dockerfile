# Use Python 3.12 slim image
FROM python:3.12-slim

# Set working directory
WORKDIR /app

# Install uv for fast dependency management
COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv

# Copy dependency files
COPY pyproject.toml uv.lock ./

# Install dependencies
RUN uv sync --frozen --no-cache

# Copy application code
COPY app/ ./app/
# We don't strictly need main.py if we run uvicorn directly, but good to have for reference or scripts
COPY main.py .

# Create directories for data
RUN mkdir -p uploads thumbnails

# Expose port
EXPOSE 8000

# Run the application using uv run to leverage the virtual environment
# Using shell form to allow variable expansion
CMD uv run uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}

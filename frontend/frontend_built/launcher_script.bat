@echo off
if not exist .env (
    echo [WARNING] .env file not found. Using default settings from docker-compose.yml.
    echo To customize ports or URLs, copy env.example to .env and edit it.
)
docker compose down
docker-compose up -d --build --remove-orphans

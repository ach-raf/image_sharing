#!/bin/sh

# Default to localhost if not set
API_URL=${API_URL:-http://localhost:8000/api}
PORT=${PORT:-6222}

# Write config.js
echo "window.ENV = { API_URL: '$API_URL' };" > /usr/share/nginx/html/config.js

# Substitute environment variables in nginx config
envsubst '${PORT}' < /etc/nginx/conf.d/default.conf.template > /etc/nginx/conf.d/default.conf

# Start Nginx
exec "$@"

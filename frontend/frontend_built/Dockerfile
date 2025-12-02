# Production stage
FROM nginx:alpine

# Copy the built React Vite app from dist folder
# Assumes the user has run 'npm run build' locally before building this image
COPY dist/ /usr/share/nginx/html

# Copy the Nginx configuration template
COPY frontend_built/nginx.conf.template /etc/nginx/conf.d/default.conf.template

# Copy entrypoint script
COPY frontend_built/env.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

EXPOSE 6222

ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]

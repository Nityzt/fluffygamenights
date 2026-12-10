# Build context is the repo root (see docker-compose.yml): the app imports the
# shared fixtures in /contracts, so both folders are copied in.

# Build stage: compile the Vite app (mocks are never enabled in the image)
FROM node:24-alpine AS build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY contracts /app/contracts
COPY frontend/ ./
RUN npm run build

# Serve stage: static files behind nginx, which also proxies /api to the backend
FROM nginx:1.27-alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 80

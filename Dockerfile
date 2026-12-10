# Stage 1: Build the Vite React application
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package manifest first for better layer caching
COPY package.json ./

# Install dependencies
RUN npm install --no-audit --no-fund

# Copy application source files
COPY . .

# Build production static bundle into /app/dist
RUN npm run build

# Stage 2: Serve static files with Nginx
FROM nginx:1.27-alpine AS production

# Copy custom Nginx configuration for SPA routing & asset caching
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built static assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

# Use official Bun image as base
FROM oven/bun:1 AS base
WORKDIR /app

# Install OpenSSL for Prisma
RUN apt-get update -y && apt-get install -y openssl

# Install dependencies stage
FROM base AS install
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile

# Build frontend stage
FROM base AS build-frontend
COPY --from=install /app/node_modules ./node_modules
COPY . .

# Set API URL for production build
ENV VITE_API_URL=/api

# Build the frontend
RUN bun run build

# Generate Prisma client
RUN bunx prisma generate

# Backend production stage
FROM base AS backend
WORKDIR /app

# Copy necessary files for backend
COPY --from=install /app/node_modules ./node_modules
COPY --from=build-frontend /app/generated ./generated
COPY package.json ./
COPY prisma ./prisma
COPY src/backend ./src/backend

# Create directory for SQLite database
RUN mkdir -p /app/data

# Expose backend port
EXPOSE 3000

# Set environment variables
ENV NODE_ENV=production
ENV DATABASE_URL=file:/app/data/dev.db

# Default command - run migrations and start backend
CMD ["sh", "-c", "bunx prisma migrate deploy && bun run src/backend/index.ts"]

# Nginx stage for frontend
FROM nginx:alpine AS frontend
WORKDIR /usr/share/nginx/html

# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*

# Copy built frontend from build stage
COPY --from=build-frontend /app/dist .

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]

#!/bin/sh
set -e

echo "Starting Excel to SQL POC Application..."

# Run Prisma migrations
echo "Running database migrations..."
bunx prisma migrate deploy

# Generate Prisma client if not already generated
if [ ! -d "/app/generated/prisma" ]; then
  echo "Generating Prisma client..."
  bunx prisma generate
fi

# Check if we're in development or production mode
if [ "$NODE_ENV" = "production" ]; then
  echo "Starting in PRODUCTION mode..."
  echo "Backend server will run on port 3000"
  exec bun run src/backend/index.ts
else
  echo "Starting in DEVELOPMENT mode..."
  echo "Backend server will run on port 3000"
  echo "Frontend dev server will run on port 5173"
  exec bun run dev
fi

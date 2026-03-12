#!/bin/bash

# Build script for Culture Amp Analytics Dashboard
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Environment setup
ENVIRONMENT=${1:-development}
BUILD_START=$(date +%s)

echo -e "${BLUE}🏗️  Building Culture Amp Analytics Dashboard${NC}"
echo -e "${YELLOW}📦 Environment: ${ENVIRONMENT}${NC}"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js 20+${NC}"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2)
REQUIRED_VERSION="20.0.0"

if [ "$(printf '%s\n' "$REQUIRED_VERSION" "$NODE_VERSION" | sort -V | head -n1)" != "$REQUIRED_VERSION" ]; then
    echo -e "${RED}❌ Node.js version $NODE_VERSION is not supported. Please use Node.js 20+${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Node.js version check passed${NC}"

# Install dependencies
echo -e "${YELLOW}📦 Installing dependencies...${NC}"
npm ci

# Type checking
echo -e "${YELLOW}🔍 Running TypeScript type check...${NC}"
npm run type-check

# Linting
echo -e "${YELLOW}🔧 Running ESLint...${NC}"
npm run lint

# Testing
echo -e "${YELLOW}🧪 Running tests...${NC}"
npm run test

# Generate Prisma client
echo -e "${YELLOW}🗄️  Generating Prisma client...${NC}"
cd packages/backend
npx prisma generate
cd ../..

# Build packages
echo -e "${YELLOW}🏗️  Building packages...${NC}"
npm run build

# Check if build was successful
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Build completed successfully!${NC}"
    echo -e "${GREEN}📦 Frontend build: packages/frontend/dist${NC}"
    echo -e "${GREEN}📦 Backend build: packages/backend/dist${NC}"
else
    echo -e "${RED}❌ Build failed${NC}"
    exit 1
fi

# Optional: Run production test
if [ "$1" = "--test-prod" ]; then
    echo -e "${YELLOW}🔍 Testing production build...${NC}"

    # Start backend in background
    cd packages/backend
    NODE_ENV=production node dist/index.js &
    BACKEND_PID=$!
    cd ../..

    # Wait for backend to start
    sleep 5

    # Test health endpoint
    if curl -f http://localhost:3001/health > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Production build test passed${NC}"
    else
        echo -e "${RED}❌ Production build test failed${NC}"
    fi

    # Clean up
    kill $BACKEND_PID
fi

echo -e "${GREEN}🎉 All done! Your application is ready for deployment.${NC}"
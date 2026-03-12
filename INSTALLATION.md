# Installation Guide

This guide will walk you through setting up the Culture Amp Analytics Dashboard project from scratch.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js 20+** and **npm 9+**
- **PostgreSQL 15+**
- **Redis 7+**
- **Docker 24+** (optional but recommended)
- **Git**

### Quick Prerequisites Check

```bash
node --version  # Should be 20.0.0 or higher
npm --version   # Should be 9.0.0 or higher
psql --version  # Should be 15.0 or higher
redis-server --version  # Should be 7.0 or higher
docker --version  # Should be 24.0 or higher
```

## Installation Options

### Option 1: Docker Setup (Recommended)

This is the easiest way to get started as it handles all dependencies automatically.

```bash
# 1. Clone the repository
git clone https://github.com/your-username/culture-amp-analytics-dashboard
cd culture-amp-analytics-dashboard

# 2. Set up environment variables
cp .env.example .env
cp packages/frontend/.env.example packages/frontend/.env

# 3. Edit the environment variables (add your Anthropic API key)
# Edit .env and add your ANTHROPIC_API_KEY

# 4. Start all services with Docker
npm run docker:up

# 5. Wait for services to start (about 30-60 seconds)
# Check logs to see when ready
npm run docker:logs

# 6. Open your browser
# Frontend: http://localhost:3000
# Backend API: http://localhost:3001
# Database: localhost:5432
```

That's it! Skip to the [First Run](#first-run) section.

### Option 2: Manual Setup

If you prefer to run services locally without Docker:

#### Step 1: Install Dependencies

```bash
# Clone the repository
git clone https://github.com/your-username/culture-amp-analytics-dashboard
cd culture-amp-analytics-dashboard

# Install all dependencies (this may take a few minutes)
npm install
```

#### Step 2: Set Up Environment Variables

```bash
# Copy environment templates
cp .env.example .env
cp packages/frontend/.env.example packages/frontend/.env

# Edit the main environment file
nano .env  # or use your preferred editor
```

**Required Environment Variables:**
- `ANTHROPIC_API_KEY`: Your Claude API key from Anthropic
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `JWT_SECRET`: A secure random string for JWT tokens

#### Step 3: Set Up Databases

**PostgreSQL:**
```bash
# Create database
createdb culture_amp_analytics
createdb culture_amp_analytics_test

# Or using psql
psql -c "CREATE DATABASE culture_amp_analytics;"
psql -c "CREATE DATABASE culture_amp_analytics_test;"
```

**Redis:**
```bash
# Start Redis server
redis-server

# Or start as service (Linux/macOS)
sudo systemctl start redis
# brew services start redis
```

#### Step 4: Set Up Database Schema

```bash
# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed with sample data
npm run db:seed
```

#### Step 5: Build Shared Package

```bash
# Build shared types package
npm run build:shared
```

#### Step 6: Start Development Servers

```bash
# Start both frontend and backend
npm run dev

# Or start individually:
# npm run dev:frontend  (runs on port 3000)
# npm run dev:backend   (runs on port 3001)
```

## First Run

### Access the Application

1. **Frontend**: http://localhost:3000
2. **Backend API**: http://localhost:3001/health
3. **API Documentation**: http://localhost:3001/api-docs
4. **Database Admin**: `npm run db:studio`

### Default Login

- **Email**: `admin@cultureamp.com`
- **Password**: `admin123`

### Verify Installation

Run the health checks:

```bash
# Check if all services are running
curl http://localhost:3001/health

# Check frontend is serving
curl http://localhost:3000

# Run tests to verify everything works
npm run test
```

## Development Workflow

### Common Commands

```bash
# Development
npm run dev              # Start both frontend and backend
npm run dev:frontend     # Start only frontend
npm run dev:backend      # Start only backend

# Building
npm run build            # Build all packages
npm run build:frontend   # Build only frontend
npm run build:backend    # Build only backend

# Testing
npm run test             # Run all tests
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Generate coverage report
npm run test:e2e         # Run end-to-end tests

# Database
npm run db:generate      # Generate Prisma client
npm run db:migrate       # Run database migrations
npm run db:seed          # Seed database with sample data
npm run db:studio        # Open Prisma Studio
npm run db:reset         # Reset database and reseed

# Code Quality
npm run lint             # Lint all packages
npm run lint:fix         # Fix linting issues
npm run format           # Format code with Prettier
npm run type-check       # Run TypeScript type checking

# Docker
npm run docker:up        # Start all services
npm run docker:down      # Stop all services
npm run docker:logs      # View logs
npm run docker:clean     # Clean up Docker resources
```

### Project Structure

```
culture-amp-analytics-dashboard/
├── packages/
│   ├── frontend/        # React TypeScript app
│   ├── backend/         # Node.js API server
│   └── shared/          # Shared TypeScript types
├── docker/              # Docker configuration
├── docs/                # Documentation
└── scripts/             # Build and deployment scripts
```

## Troubleshooting

### Common Issues

**1. Port Already in Use**
```bash
# Kill processes on ports 3000/3001
npx kill-port 3000 3001
```

**2. Database Connection Issues**
```bash
# Check if PostgreSQL is running
pg_isready

# Check connection string in .env file
echo $DATABASE_URL
```

**3. Redis Connection Issues**
```bash
# Check if Redis is running
redis-cli ping  # Should return "PONG"
```

**4. Node Version Issues**
```bash
# Use Node Version Manager
nvm use 20
# or
nvm install 20
nvm use 20
```

**5. Permission Issues**
```bash
# Fix npm permissions
sudo chown -R $(whoami) ~/.npm
```

**6. Package Installation Issues**
```bash
# Clear npm cache and reinstall
npm run clean
npm install
```

### Getting Help

- **Issues**: Create an issue on GitHub
- **Documentation**: Check the `/docs` folder
- **API Docs**: http://localhost:3001/api-docs (when running)

### Performance Tips

1. **Use Docker** for consistent development environment
2. **Enable caching** in your IDE for TypeScript
3. **Use `npm run dev`** instead of starting services individually
4. **Keep dependencies updated** with `npm update`

## Next Steps

1. **Explore the codebase** - Start with `packages/frontend/src/App.tsx`
2. **Run tests** - `npm run test` to ensure everything works
3. **Try the API** - Visit http://localhost:3001/api-docs
4. **Customize** - Update branding, add features, etc.
5. **Deploy** - Use Docker Compose for production deployment

## Environment Variables Reference

### Backend (.env)
```bash
# Database
DATABASE_URL=postgresql://postgres:postgres123@localhost:5432/culture_amp_analytics

# Redis
REDIS_URL=redis://:redis123@localhost:6379

# Authentication
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=24h

# AI Integration
ANTHROPIC_API_KEY=your-anthropic-api-key-here

# Application
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3000
```

### Frontend (packages/frontend/.env)
```bash
# API Configuration
VITE_API_URL=http://localhost:3001/api
VITE_SOCKET_URL=http://localhost:3001

# Application
VITE_APP_NAME=Culture Amp Analytics Dashboard

# Features
VITE_ENABLE_AI_INSIGHTS=true
VITE_ENABLE_REAL_TIME_UPDATES=true
```

Happy coding! 🚀
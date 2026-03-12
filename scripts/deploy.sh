#!/bin/bash

# Deployment script for Culture Amp Analytics Dashboard
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
ENVIRONMENT=${1:-staging}
PROJECT_NAME="culture-amp-analytics"
BACKUP_DIR="backups"

echo -e "${BLUE}🚀 Deploying Culture Amp Analytics Dashboard${NC}"
echo -e "${YELLOW}🎯 Target environment: ${ENVIRONMENT}${NC}"

# Validate environment
if [[ ! "$ENVIRONMENT" =~ ^(staging|production)$ ]]; then
    echo -e "${RED}❌ Invalid environment: $ENVIRONMENT${NC}"
    echo -e "Valid environments: staging, production"
    exit 1
fi

# Check required tools
echo -e "${YELLOW}🔧 Checking required tools...${NC}"
for tool in docker docker-compose curl; do
    if ! command -v $tool &> /dev/null; then
        echo -e "${RED}❌ $tool is not installed${NC}"
        exit 1
    fi
done
echo -e "${GREEN}✅ All required tools are available${NC}"

# Check environment file
ENV_FILE=".env.${ENVIRONMENT}"
if [[ ! -f "$ENV_FILE" ]]; then
    echo -e "${RED}❌ Environment file not found: $ENV_FILE${NC}"
    echo -e "Create $ENV_FILE with required environment variables"
    exit 1
fi

# Load environment variables
echo -e "${YELLOW}🔧 Loading environment variables from $ENV_FILE${NC}"
set -a
source "$ENV_FILE"
set +a

# Validate required environment variables
required_vars=(
    "POSTGRES_DB"
    "POSTGRES_USER"
    "POSTGRES_PASSWORD"
    "REDIS_PASSWORD"
    "JWT_SECRET"
    "CORS_ORIGIN"
)

missing_vars=()
for var in "${required_vars[@]}"; do
    if [[ -z "${!var}" ]]; then
        missing_vars+=("$var")
    fi
done

if [[ ${#missing_vars[@]} -gt 0 ]]; then
    echo -e "${RED}❌ Missing required environment variables:${NC}"
    printf '%s\n' "${missing_vars[@]}"
    exit 1
fi

# Create backup directory
mkdir -p "$BACKUP_DIR"

# Pre-deployment checks
echo -e "${YELLOW}🔍 Running pre-deployment checks...${NC}"

# Check if services are already running
if docker-compose -f docker-compose.prod.yml ps | grep -q "Up"; then
    echo -e "${YELLOW}⚠️  Services are currently running${NC}"

    # Create database backup if production
    if [[ "$ENVIRONMENT" = "production" ]]; then
        echo -e "${YELLOW}💾 Creating database backup...${NC}"
        BACKUP_FILE="$BACKUP_DIR/db_backup_$(date +%Y%m%d_%H%M%S).sql"
        docker-compose -f docker-compose.prod.yml exec -T postgres \
            pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" > "$BACKUP_FILE"
        echo -e "${GREEN}✅ Database backup created: $BACKUP_FILE${NC}"
    fi

    # Graceful shutdown
    echo -e "${YELLOW}🔄 Gracefully stopping services...${NC}"
    docker-compose -f docker-compose.prod.yml down
fi

# Build images
echo -e "${YELLOW}🏗️  Building Docker images...${NC}"
docker-compose -f docker-compose.prod.yml build --no-cache

# Start services
echo -e "${YELLOW}🚀 Starting services...${NC}"
docker-compose -f docker-compose.prod.yml up -d

# Wait for services to be ready
echo -e "${YELLOW}⏳ Waiting for services to be ready...${NC}"

# Health check function
check_health() {
    local service=$1
    local url=$2
    local max_attempts=30
    local attempt=1

    while [[ $attempt -le $max_attempts ]]; do
        if curl -f -s "$url" > /dev/null; then
            echo -e "${GREEN}✅ $service is healthy${NC}"
            return 0
        fi

        echo -n "."
        sleep 5
        ((attempt++))
    done

    echo -e "${RED}❌ $service health check failed${NC}"
    return 1
}

# Wait for database
echo -e "${YELLOW}🗄️  Checking database...${NC}"
max_attempts=20
attempt=1
while [[ $attempt -le $max_attempts ]]; do
    if docker-compose -f docker-compose.prod.yml exec -T postgres \
        pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB" > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Database is ready${NC}"
        break
    fi
    echo -n "."
    sleep 3
    ((attempt++))
done

if [[ $attempt -gt $max_attempts ]]; then
    echo -e "${RED}❌ Database failed to start${NC}"
    exit 1
fi

# Check backend health
check_health "Backend API" "http://localhost:3001/api/health" || exit 1

# Check frontend health
check_health "Frontend" "http://localhost/health" || exit 1

# Run database migrations if production
if [[ "$ENVIRONMENT" = "production" ]]; then
    echo -e "${YELLOW}📊 Running database migrations...${NC}"
    docker-compose -f docker-compose.prod.yml exec backend npm run db:migrate
fi

# Run post-deployment tests
echo -e "${YELLOW}🧪 Running post-deployment tests...${NC}"

# Test API endpoints
api_tests=(
    "GET:/api/health"
    "GET:/api/auth/health"
)

for test in "${api_tests[@]}"; do
    method=$(echo "$test" | cut -d: -f1)
    endpoint=$(echo "$test" | cut -d: -f2)

    if [[ "$method" = "GET" ]]; then
        if curl -f -s "http://localhost:3001$endpoint" > /dev/null; then
            echo -e "${GREEN}✅ $method $endpoint${NC}"
        else
            echo -e "${RED}❌ $method $endpoint${NC}"
        fi
    fi
done

# Show deployment summary
echo -e "${BLUE}📊 Deployment Summary${NC}"
echo -e "Environment: ${ENVIRONMENT}"
echo -e "Deployment time: $(date)"
echo -e "Services status:"

docker-compose -f docker-compose.prod.yml ps

# Show service URLs
echo -e "${BLUE}🔗 Service URLs:${NC}"
echo -e "Frontend: http://localhost"
echo -e "Backend API: http://localhost:3001/api"
echo -e "Health Check: http://localhost:3001/api/health"

if [[ "$ENVIRONMENT" = "production" ]]; then
    echo -e "Monitoring: http://localhost:9090 (Prometheus)"
    echo -e "Grafana: http://localhost:3000 (if monitoring enabled)"
fi

# Show logs command
echo -e "${YELLOW}📝 To view logs, run:${NC}"
echo -e "docker-compose -f docker-compose.prod.yml logs -f"

echo -e "${GREEN}🎉 Deployment completed successfully!${NC}"

# Optional: Send notification (Slack, email, etc.)
if [[ -n "$SLACK_WEBHOOK_URL" ]]; then
    curl -X POST -H 'Content-type: application/json' \
        --data "{\"text\":\"✅ $PROJECT_NAME deployed to $ENVIRONMENT successfully\"}" \
        "$SLACK_WEBHOOK_URL" || true
fi
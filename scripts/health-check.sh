#!/bin/bash

# Health check script for Culture Amp Analytics Dashboard
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
BACKEND_URL=${BACKEND_URL:-"http://localhost:3001"}
FRONTEND_URL=${FRONTEND_URL:-"http://localhost"}
TIMEOUT=${TIMEOUT:-10}

echo -e "${BLUE}🏥 Health Check - Culture Amp Analytics Dashboard${NC}"
echo -e "${YELLOW}🕐 Timeout: ${TIMEOUT}s${NC}"

# Function to check service health
check_service() {
    local service_name=$1
    local url=$2
    local expected_status=${3:-200}

    echo -n "🔍 Checking $service_name... "

    # Use curl with timeout and follow redirects
    response=$(curl -s -w "%{http_code}" -o /tmp/health_response \
        --connect-timeout "$TIMEOUT" \
        --max-time "$TIMEOUT" \
        "$url" 2>/dev/null || echo "000")

    if [[ "$response" -eq "$expected_status" ]]; then
        echo -e "${GREEN}✅ Healthy (HTTP $response)${NC}"
        return 0
    else
        echo -e "${RED}❌ Unhealthy (HTTP $response)${NC}"
        if [[ -f /tmp/health_response ]]; then
            echo -e "${YELLOW}Response body:${NC}"
            cat /tmp/health_response
            echo
        fi
        return 1
    fi
}

# Function to check database connectivity
check_database() {
    echo -n "🗄️  Checking database connection... "

    if docker-compose ps | grep -q "culture-amp-db.*Up"; then
        # Try to connect to the database
        if docker-compose exec -T postgres pg_isready -q; then
            echo -e "${GREEN}✅ Connected${NC}"
            return 0
        else
            echo -e "${RED}❌ Connection failed${NC}"
            return 1
        fi
    else
        echo -e "${RED}❌ Database container not running${NC}"
        return 1
    fi
}

# Function to check Redis connectivity
check_redis() {
    echo -n "📦 Checking Redis connection... "

    if docker-compose ps | grep -q "culture-amp-redis.*Up"; then
        # Try to ping Redis
        if docker-compose exec -T redis redis-cli ping | grep -q "PONG"; then
            echo -e "${GREEN}✅ Connected${NC}"
            return 0
        else
            echo -e "${RED}❌ Connection failed${NC}"
            return 1
        fi
    else
        echo -e "${RED}❌ Redis container not running${NC}"
        return 1
    fi
}

# Function to check Docker services
check_docker_services() {
    echo -e "${YELLOW}🐳 Docker Services Status:${NC}"

    services=("postgres" "redis" "backend" "frontend")
    all_up=true

    for service in "${services[@]}"; do
        container_name="culture-amp-$service"
        if docker ps --filter "name=$container_name" --filter "status=running" | grep -q "$container_name"; then
            echo -e "   $service: ${GREEN}✅ Running${NC}"
        else
            echo -e "   $service: ${RED}❌ Not running${NC}"
            all_up=false
        fi
    done

    return $all_up
}

# Function to check system resources
check_resources() {
    echo -e "${YELLOW}💾 System Resources:${NC}"

    # Disk usage
    disk_usage=$(df -h / | awk 'NR==2 {print $5}' | sed 's/%//')
    if [[ $disk_usage -lt 80 ]]; then
        echo -e "   Disk usage: ${GREEN}$disk_usage%${NC}"
    elif [[ $disk_usage -lt 90 ]]; then
        echo -e "   Disk usage: ${YELLOW}$disk_usage% (Warning)${NC}"
    else
        echo -e "   Disk usage: ${RED}$disk_usage% (Critical)${NC}"
    fi

    # Memory usage
    if command -v free &> /dev/null; then
        memory_usage=$(free | grep Mem | awk '{printf("%.1f", $3/$2 * 100.0)}')
        echo -e "   Memory usage: ${GREEN}${memory_usage}%${NC}"
    fi

    # Load average
    if [[ -f /proc/loadavg ]]; then
        load_avg=$(cat /proc/loadavg | cut -d' ' -f1)
        echo -e "   Load average: ${GREEN}$load_avg${NC}"
    fi
}

# Function to run comprehensive health checks
run_health_checks() {
    local exit_code=0

    # Check Docker services first
    check_docker_services || exit_code=1

    # Check infrastructure
    check_database || exit_code=1
    check_redis || exit_code=1

    # Check application services
    check_service "Backend API" "$BACKEND_URL/api/health" || exit_code=1
    check_service "Frontend" "$FRONTEND_URL/health" || exit_code=1

    # Check specific API endpoints
    check_service "Auth Health" "$BACKEND_URL/api/auth/health" || exit_code=1
    check_service "Analytics Health" "$BACKEND_URL/api/analytics/health" 200 || exit_code=1

    # Check system resources
    check_resources

    return $exit_code
}

# Function to generate health report
generate_report() {
    local status=$1
    local report_file="health-report-$(date +%Y%m%d_%H%M%S).json"

    cat > "$report_file" << EOF
{
    "timestamp": "$(date -Iseconds)",
    "status": "$status",
    "services": {
        "backend": {
            "url": "$BACKEND_URL/api/health",
            "status": "$(check_service "Backend" "$BACKEND_URL/api/health" >/dev/null 2>&1 && echo "healthy" || echo "unhealthy")"
        },
        "frontend": {
            "url": "$FRONTEND_URL/health",
            "status": "$(check_service "Frontend" "$FRONTEND_URL/health" >/dev/null 2>&1 && echo "healthy" || echo "unhealthy")"
        },
        "database": {
            "status": "$(check_database >/dev/null 2>&1 && echo "healthy" || echo "unhealthy")"
        },
        "redis": {
            "status": "$(check_redis >/dev/null 2>&1 && echo "healthy" || echo "unhealthy")"
        }
    },
    "system": {
        "disk_usage": "$(df -h / | awk 'NR==2 {print $5}')",
        "uptime": "$(uptime -p 2>/dev/null || echo 'Unknown')"
    }
}
EOF

    echo -e "${BLUE}📄 Health report saved: $report_file${NC}"
}

# Main execution
echo -e "${BLUE}Starting health checks...${NC}"

if run_health_checks; then
    echo -e "${GREEN}🎉 All health checks passed!${NC}"
    generate_report "healthy"
    exit 0
else
    echo -e "${RED}💥 Some health checks failed!${NC}"
    generate_report "unhealthy"

    # Show troubleshooting tips
    echo -e "${YELLOW}🔧 Troubleshooting tips:${NC}"
    echo -e "1. Check Docker containers: docker-compose ps"
    echo -e "2. View logs: docker-compose logs"
    echo -e "3. Restart services: docker-compose restart"
    echo -e "4. Check environment variables in .env files"

    exit 1
fi
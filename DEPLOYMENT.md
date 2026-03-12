# Deployment Guide - Culture Amp Analytics Dashboard

This guide provides comprehensive instructions for deploying the Culture Amp Analytics Dashboard in both development and production environments.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Development Deployment](#development-deployment)
- [Production Deployment](#production-deployment)
- [Environment Configuration](#environment-configuration)
- [Docker Deployment](#docker-deployment)
- [Health Checks and Monitoring](#health-checks-and-monitoring)
- [Troubleshooting](#troubleshooting)
- [CI/CD Pipeline](#cicd-pipeline)

## Prerequisites

### System Requirements

- **Node.js**: >= 20.0.0
- **npm**: >= 9.0.0
- **Docker**: >= 24.0.0
- **Docker Compose**: >= 2.0.0
- **PostgreSQL**: >= 15.0 (if not using Docker)
- **Redis**: >= 7.0 (if not using Docker)

### Development Tools

- Git
- curl (for health checks)
- A text editor or IDE

## Quick Start

For the fastest way to get the application running:

```bash
# Clone the repository
git clone <repository-url>
cd culture-amp-analytics-dashboard

# Copy environment file and configure
cp .env.example .env
# Edit .env with your configuration

# Start with Docker Compose
npm run docker:up

# Check if everything is running
npm run health:check
```

Access the application:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001/api
- Health Check: http://localhost:3001/api/health

## Development Deployment

### 1. Environment Setup

```bash
# Copy the environment template
cp .env.example .env

# Edit the environment file with your settings
nano .env
```

### 2. Install Dependencies

```bash
# Install all dependencies
npm install

# Build shared packages
npm run build:shared
```

### 3. Database Setup

```bash
# Start database with Docker
docker-compose up -d postgres redis

# Or start all services
docker-compose up -d

# Run database migrations
npm run db:migrate

# Seed initial data (optional)
npm run db:seed
```

### 4. Development Server

```bash
# Start development servers
npm run dev

# Or start individually
npm run dev:backend    # Backend on port 3001
npm run dev:frontend   # Frontend on port 3000
```

### 5. Verify Installation

```bash
# Run health checks
npm run health:check

# Run tests
npm test

# Check linting
npm run lint
```

## Production Deployment

### 1. Server Preparation

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install Docker and Docker Compose
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### 2. Application Deployment

```bash
# Clone the repository
git clone <repository-url>
cd culture-amp-analytics-dashboard

# Set up production environment
cp .env.production .env
# Configure production environment variables

# Build and deploy
npm run build:prod
npm run deploy:prod

# Or use the deployment script
./scripts/deploy.sh production
```

### 3. SSL/HTTPS Setup (Production)

```bash
# Install Certbot for Let's Encrypt
sudo apt install certbot python3-certbot-nginx

# Generate SSL certificate
sudo certbot --nginx -d your-domain.com

# Update nginx configuration for SSL
# Edit docker/nginx/production.conf and uncomment SSL section
```

### 4. Production Monitoring

```bash
# Start with monitoring stack
docker-compose -f docker-compose.prod.yml --profile monitoring up -d

# Access monitoring dashboards
# Prometheus: http://your-domain:9090
# Grafana: http://your-domain:3000
```

## Environment Configuration

### Required Environment Variables

Create a `.env` file with the following variables:

```bash
# Application Settings
NODE_ENV=production
APP_VERSION=1.0.0

# Database Configuration
POSTGRES_DB=culture_amp_analytics
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your-secure-password
POSTGRES_PORT=5432

# Redis Configuration
REDIS_PASSWORD=your-redis-password
REDIS_PORT=6379

# Authentication
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=24h

# Frontend Configuration
REACT_APP_API_BASE_URL=https://your-api-domain.com/api
REACT_APP_WS_URL=wss://your-domain.com
CORS_ORIGIN=https://your-domain.com

# Security
TRUST_PROXY=true
SECURE_COOKIES=true
```

### Environment-Specific Files

- `.env.example` - Template with all available options
- `.env.production` - Production defaults
- `.env.development` - Development settings (create if needed)

## Docker Deployment

### Development with Docker

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Production with Docker

```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Start production stack
docker-compose -f docker-compose.prod.yml up -d

# Monitor services
docker-compose -f docker-compose.prod.yml ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f
```

### Docker Commands Reference

```bash
# Build specific service
docker-compose build backend

# Restart a service
docker-compose restart backend

# Execute command in container
docker-compose exec backend npm run db:migrate

# View service logs
docker-compose logs -f backend

# Clean up containers and images
npm run docker:clean
```

## Health Checks and Monitoring

### Health Check Endpoints

- **Basic Health**: `GET /api/health`
- **Detailed Health**: `GET /api/health/detailed`
- **Liveness Probe**: `GET /api/health/live`
- **Readiness Probe**: `GET /api/health/ready`
- **Metrics**: `GET /api/health/metrics`

### Monitoring Setup

```bash
# Run health check script
./scripts/health-check.sh

# Check specific service
curl -f http://localhost:3001/api/health/detailed

# Get Prometheus metrics
curl http://localhost:3001/api/health/metrics
```

### Grafana Dashboards

1. Access Grafana at http://localhost:3000
2. Login with admin/admin123 (change default password)
3. Import dashboards from `docker/grafana/dashboards/`

### Prometheus Alerts

Alert rules are configured in `docker/prometheus/alert_rules.yml`:
- High error rate (>5%)
- Memory usage (>80%)
- Slow response time (>2s)
- Service down alerts

## Troubleshooting

### Common Issues

#### Application Won't Start

```bash
# Check logs
docker-compose logs

# Verify environment variables
cat .env

# Check port conflicts
netstat -tulpn | grep :3001
```

#### Database Connection Issues

```bash
# Check database status
docker-compose exec postgres pg_isready

# Connect to database
docker-compose exec postgres psql -U postgres -d culture_amp_analytics

# Reset database
npm run db:reset
```

#### Health Check Failures

```bash
# Run detailed health check
./scripts/health-check.sh

# Check individual services
curl -f http://localhost:3001/api/health/detailed
curl -f http://localhost/health

# View service logs
docker-compose logs backend
```

#### Performance Issues

```bash
# Check resource usage
docker stats

# View performance metrics
curl http://localhost:3001/api/health/metrics

# Check system resources
./scripts/health-check.sh
```

### Log Analysis

```bash
# View all logs
docker-compose logs -f

# Backend logs only
docker-compose logs -f backend

# Filter by error level
docker-compose logs backend | grep ERROR

# Save logs to file
docker-compose logs > application.log
```

## CI/CD Pipeline

### GitHub Actions Example

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Build application
        run: npm run build:prod

      - name: Deploy to server
        run: |
          ssh user@your-server 'cd /path/to/app && git pull && npm run deploy:prod'
```

### Deployment Scripts

Use the provided scripts for automated deployment:

```bash
# Build for production
./scripts/build.sh production

# Deploy to production
./scripts/deploy.sh production

# Health check after deployment
./scripts/health-check.sh
```

### Rollback Strategy

```bash
# Quick rollback using Docker
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d --scale backend=0
# Deploy previous version, then scale back up
docker-compose -f docker-compose.prod.yml up -d
```

## Security Considerations

### Environment Variables

- Use strong passwords for databases
- Generate secure JWT secrets
- Enable HTTPS in production
- Configure CORS properly

### Docker Security

```bash
# Run containers as non-root users
# Update images regularly
docker-compose pull
docker-compose up -d --build

# Scan for vulnerabilities
docker scout quickview
```

### Network Security

- Use firewall rules to restrict access
- Enable rate limiting
- Monitor failed login attempts
- Use SSL/TLS certificates

## Performance Optimization

### Database Optimization

```sql
-- Create indexes for better query performance
CREATE INDEX idx_surveys_created_at ON surveys(created_at);
CREATE INDEX idx_responses_survey_id ON responses(survey_id);
```

### Caching Strategy

- Redis for session storage and API caching
- Nginx for static asset caching
- CDN for global content delivery

### Monitoring Performance

```bash
# Check application metrics
curl http://localhost:3001/api/health/metrics

# Monitor Docker resource usage
docker stats --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}"
```

## Backup and Recovery

### Database Backups

```bash
# Create backup
docker-compose exec postgres pg_dump -U postgres culture_amp_analytics > backup.sql

# Restore backup
docker-compose exec -T postgres psql -U postgres culture_amp_analytics < backup.sql
```

### Full System Backup

```bash
# Backup volumes
docker run --rm -v culture-amp-analytics-dashboard_postgres_data:/data -v $(pwd):/backup alpine tar czf /backup/postgres_backup.tar.gz -C /data .
```

## Support and Maintenance

### Regular Maintenance Tasks

1. Update dependencies monthly
2. Review and rotate secrets quarterly
3. Monitor disk usage and logs
4. Update SSL certificates before expiry
5. Review security logs weekly

### Getting Help

- Check application logs first
- Run health check scripts
- Review this deployment guide
- Check GitHub issues
- Contact the development team

---

## Quick Reference Commands

```bash
# Start development environment
npm run dev

# Start production environment
npm run docker:up:prod

# Build for production
npm run build:prod

# Run health checks
./scripts/health-check.sh

# Deploy to production
./scripts/deploy.sh production

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

For additional help and detailed configuration options, refer to the individual configuration files and inline documentation.
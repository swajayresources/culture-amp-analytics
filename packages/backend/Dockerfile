# Multi-stage build for Node.js backend

# Build stage
FROM node:18-alpine AS build

# Install build dependencies
RUN apk add --no-cache python3 make g++

# Set working directory
WORKDIR /app

# Copy package files for better layer caching
COPY package*.json ./
COPY packages/backend/package*.json ./packages/backend/

# Install all dependencies including devDependencies for build
RUN npm ci --silent

# Copy source code
COPY packages/backend/ ./packages/backend/

# Build the application
WORKDIR /app/packages/backend
RUN npm run build

# Production stage
FROM node:18-alpine AS production

# Install curl for health checks and dumb-init for proper signal handling
RUN apk add --no-cache curl dumb-init

# Create app user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Set working directory
WORKDIR /app

# Copy package files
COPY packages/backend/package*.json ./

# Install production dependencies only
RUN npm install --only=production --silent && \
    npm cache clean --force

# Copy built application from build stage
COPY --from=build /app/packages/backend/dist ./dist

# Copy any static assets or configuration files
COPY --from=build /app/packages/backend/src/config ./src/config

# Create necessary directories and set permissions
RUN mkdir -p logs uploads temp && \
    chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3001/api/health || exit 1

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application
CMD ["node", "dist/server.js"]
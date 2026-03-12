#!/bin/sh

# Health check script for nginx frontend
set -e

# Check if nginx is responding
if curl -f http://localhost/health > /dev/null 2>&1; then
    echo "Frontend health check passed"
    exit 0
else
    echo "Frontend health check failed"
    exit 1
fi
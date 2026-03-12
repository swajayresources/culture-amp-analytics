import { Request, Response, NextFunction } from 'express';
import { performance } from 'perf_hooks';
import { logger } from '../lib/logger';

// Performance metrics interface
interface PerformanceMetrics {
  route: string;
  method: string;
  statusCode: number;
  duration: number;
  timestamp: number;
  memoryUsage: NodeJS.MemoryUsage;
  userAgent?: string;
  ip?: string;
  userId?: string;
  queryParams?: any;
  bodySize?: number;
  responseSize?: number;
}

// Performance monitoring class
class PerformanceMonitor {
  private metrics: PerformanceMetrics[] = [];
  private readonly MAX_METRICS = 10000; // Keep last 10k metrics in memory
  private readonly SLOW_REQUEST_THRESHOLD = 1000; // 1 second
  private readonly VERY_SLOW_REQUEST_THRESHOLD = 5000; // 5 seconds

  constructor() {
    // Clean up old metrics every hour
    setInterval(() => {
      this.cleanup();
    }, 60 * 60 * 1000);
  }

  // Record a performance metric
  recordMetric(metric: PerformanceMetrics) {
    this.metrics.push(metric);

    // Keep metrics array size manageable
    if (this.metrics.length > this.MAX_METRICS) {
      this.metrics = this.metrics.slice(-this.MAX_METRICS + 1000); // Keep newest 9000
    }

    // Log slow requests
    this.checkForSlowRequests(metric);
  }

  // Check for slow requests and log warnings
  private checkForSlowRequests(metric: PerformanceMetrics) {
    if (metric.duration > this.VERY_SLOW_REQUEST_THRESHOLD) {
      logger.error('Very slow request detected', {
        route: metric.route,
        method: metric.method,
        duration: metric.duration,
        statusCode: metric.statusCode,
        userId: metric.userId,
        memoryUsage: metric.memoryUsage
      });
    } else if (metric.duration > this.SLOW_REQUEST_THRESHOLD) {
      logger.warn('Slow request detected', {
        route: metric.route,
        method: metric.method,
        duration: metric.duration,
        statusCode: metric.statusCode,
        userId: metric.userId
      });
    }
  }

  // Get performance statistics
  getStats(timeRange: number = 3600000): {
    totalRequests: number;
    averageResponseTime: number;
    slowRequests: number;
    errorRate: number;
    requestsPerMinute: number;
    topSlowRoutes: Array<{ route: string; avgDuration: number; count: number }>;
    statusCodeDistribution: Record<string, number>;
    memoryStats: {
      averageHeapUsed: number;
      maxHeapUsed: number;
      averageHeapTotal: number;
    };
  } {
    const now = Date.now();
    const cutoff = now - timeRange;

    const relevantMetrics = this.metrics.filter(m => m.timestamp >= cutoff);

    if (relevantMetrics.length === 0) {
      return {
        totalRequests: 0,
        averageResponseTime: 0,
        slowRequests: 0,
        errorRate: 0,
        requestsPerMinute: 0,
        topSlowRoutes: [],
        statusCodeDistribution: {},
        memoryStats: {
          averageHeapUsed: 0,
          maxHeapUsed: 0,
          averageHeapTotal: 0
        }
      };
    }

    // Calculate basic stats
    const totalRequests = relevantMetrics.length;
    const totalResponseTime = relevantMetrics.reduce((sum, m) => sum + m.duration, 0);
    const averageResponseTime = totalResponseTime / totalRequests;

    const slowRequests = relevantMetrics.filter(m => m.duration > this.SLOW_REQUEST_THRESHOLD).length;
    const errorRequests = relevantMetrics.filter(m => m.statusCode >= 400).length;
    const errorRate = (errorRequests / totalRequests) * 100;

    const requestsPerMinute = (totalRequests / (timeRange / 60000));

    // Calculate top slow routes
    const routeStats: Record<string, { totalDuration: number; count: number }> = {};

    relevantMetrics.forEach(metric => {
      const key = `${metric.method} ${metric.route}`;
      if (!routeStats[key]) {
        routeStats[key] = { totalDuration: 0, count: 0 };
      }
      routeStats[key].totalDuration += metric.duration;
      routeStats[key].count++;
    });

    const topSlowRoutes = Object.entries(routeStats)
      .map(([route, stats]) => ({
        route,
        avgDuration: stats.totalDuration / stats.count,
        count: stats.count
      }))
      .sort((a, b) => b.avgDuration - a.avgDuration)
      .slice(0, 10);

    // Calculate status code distribution
    const statusCodeDistribution: Record<string, number> = {};
    relevantMetrics.forEach(metric => {
      const statusRange = `${Math.floor(metric.statusCode / 100)}xx`;
      statusCodeDistribution[statusRange] = (statusCodeDistribution[statusRange] || 0) + 1;
    });

    // Calculate memory stats
    const heapUsages = relevantMetrics.map(m => m.memoryUsage.heapUsed);
    const heapTotals = relevantMetrics.map(m => m.memoryUsage.heapTotal);

    const memoryStats = {
      averageHeapUsed: heapUsages.reduce((sum, val) => sum + val, 0) / heapUsages.length,
      maxHeapUsed: Math.max(...heapUsages),
      averageHeapTotal: heapTotals.reduce((sum, val) => sum + val, 0) / heapTotals.length
    };

    return {
      totalRequests,
      averageResponseTime,
      slowRequests,
      errorRate,
      requestsPerMinute,
      topSlowRoutes,
      statusCodeDistribution,
      memoryStats
    };
  }

  // Get metrics for a specific route
  getRouteStats(route: string, method?: string, timeRange: number = 3600000) {
    const now = Date.now();
    const cutoff = now - timeRange;

    let relevantMetrics = this.metrics.filter(m =>
      m.timestamp >= cutoff &&
      m.route === route
    );

    if (method) {
      relevantMetrics = relevantMetrics.filter(m => m.method === method);
    }

    if (relevantMetrics.length === 0) {
      return null;
    }

    const durations = relevantMetrics.map(m => m.duration);
    const sortedDurations = durations.sort((a, b) => a - b);

    return {
      count: relevantMetrics.length,
      averageDuration: durations.reduce((sum, d) => sum + d, 0) / durations.length,
      minDuration: Math.min(...durations),
      maxDuration: Math.max(...durations),
      p50: sortedDurations[Math.floor(sortedDurations.length * 0.5)],
      p95: sortedDurations[Math.floor(sortedDurations.length * 0.95)],
      p99: sortedDurations[Math.floor(sortedDurations.length * 0.99)],
      errorRate: (relevantMetrics.filter(m => m.statusCode >= 400).length / relevantMetrics.length) * 100
    };
  }

  // Clean up old metrics
  private cleanup() {
    const oneHourAgo = Date.now() - (60 * 60 * 1000);
    const originalLength = this.metrics.length;
    this.metrics = this.metrics.filter(m => m.timestamp > oneHourAgo);

    const cleaned = originalLength - this.metrics.length;
    if (cleaned > 0) {
      logger.info(`Cleaned up ${cleaned} old performance metrics`);
    }
  }

  // Export metrics for external monitoring systems
  exportMetrics(format: 'prometheus' | 'json' = 'json', timeRange: number = 3600000) {
    const stats = this.getStats(timeRange);

    if (format === 'prometheus') {
      return this.formatPrometheusMetrics(stats);
    }

    return {
      timestamp: Date.now(),
      timeRange,
      stats,
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
        cpuUsage: process.cpuUsage()
      }
    };
  }

  // Format metrics in Prometheus format
  private formatPrometheusMetrics(stats: any): string {
    const lines = [
      `# HELP http_requests_total Total HTTP requests`,
      `# TYPE http_requests_total counter`,
      `http_requests_total ${stats.totalRequests}`,
      ``,
      `# HELP http_request_duration_ms Average HTTP request duration`,
      `# TYPE http_request_duration_ms gauge`,
      `http_request_duration_ms ${stats.averageResponseTime}`,
      ``,
      `# HELP http_slow_requests_total Total slow HTTP requests`,
      `# TYPE http_slow_requests_total counter`,
      `http_slow_requests_total ${stats.slowRequests}`,
      ``,
      `# HELP http_error_rate_percent HTTP error rate percentage`,
      `# TYPE http_error_rate_percent gauge`,
      `http_error_rate_percent ${stats.errorRate}`,
      ``,
      `# HELP memory_heap_used_bytes Memory heap used in bytes`,
      `# TYPE memory_heap_used_bytes gauge`,
      `memory_heap_used_bytes ${stats.memoryStats.averageHeapUsed}`,
      ``
    ];

    // Add status code metrics
    Object.entries(stats.statusCodeDistribution).forEach(([code, count]) => {
      lines.push(`http_requests_by_status{status="${code}"} ${count}`);
    });

    return lines.join('\n');
  }
}

// Global performance monitor instance
export const performanceMonitor = new PerformanceMonitor();

// Middleware for performance monitoring
export const performanceMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const startTime = performance.now();
  const startMemory = process.memoryUsage();

  // Capture request details
  const originalSend = res.send;
  let responseSize = 0;

  // Override res.send to capture response size
  res.send = function(body: any) {
    if (body) {
      responseSize = Buffer.byteLength(body, 'utf8');
    }
    return originalSend.call(this, body);
  };

  // Capture when response finishes
  res.on('finish', () => {
    const endTime = performance.now();
    const duration = endTime - startTime;

    // Get body size if available
    let bodySize = 0;
    if (req.body && typeof req.body === 'object') {
      try {
        bodySize = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
      } catch (e) {
        // Ignore errors in body size calculation
      }
    }

    // Extract route pattern (remove dynamic segments)
    let route = req.route?.path || req.path;
    if (req.params && Object.keys(req.params).length > 0) {
      // Replace actual parameter values with placeholders
      Object.keys(req.params).forEach(param => {
        route = route.replace(req.params[param], `:${param}`);
      });
    }

    // Record performance metric
    const metric: PerformanceMetrics = {
      route,
      method: req.method,
      statusCode: res.statusCode,
      duration: Math.round(duration),
      timestamp: Date.now(),
      memoryUsage: process.memoryUsage(),
      userAgent: req.get('User-Agent'),
      ip: req.ip || req.connection.remoteAddress,
      userId: (req as any).user?.id,
      queryParams: Object.keys(req.query).length > 0 ? req.query : undefined,
      bodySize,
      responseSize
    };

    performanceMonitor.recordMetric(metric);

    // Add performance headers
    res.set({
      'X-Response-Time': `${duration}ms`,
      'X-Memory-Usage': `${Math.round(metric.memoryUsage.heapUsed / 1024 / 1024)}MB`
    });
  });

  next();
};

// Health check endpoint data
export const getHealthMetrics = () => {
  const stats = performanceMonitor.getStats();
  const memUsage = process.memoryUsage();
  const cpuUsage = process.cpuUsage();

  return {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    performance: {
      requestsPerMinute: stats.requestsPerMinute,
      averageResponseTime: stats.averageResponseTime,
      errorRate: stats.errorRate,
      slowRequestsCount: stats.slowRequests
    },
    memory: {
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
      external: Math.round(memUsage.external / 1024 / 1024), // MB
      rss: Math.round(memUsage.rss / 1024 / 1024) // MB
    },
    cpu: {
      user: cpuUsage.user,
      system: cpuUsage.system
    },
    eventLoop: {
      delay: getEventLoopDelay()
    }
  };
};

// Measure event loop delay
function getEventLoopDelay(): number {
  const start = process.hrtime();
  setImmediate(() => {
    const delta = process.hrtime(start);
    return delta[0] * 1000 + delta[1] * 1e-6; // Convert to milliseconds
  });
  return 0; // Placeholder - would need async implementation for real delay
}

// Alert system for performance issues
export class PerformanceAlerter {
  private static instance: PerformanceAlerter;
  private alertThresholds = {
    errorRate: 5, // 5% error rate
    averageResponseTime: 2000, // 2 seconds
    memoryUsage: 512 * 1024 * 1024, // 512MB
    requestsPerMinute: 1000 // 1000 requests per minute
  };

  static getInstance(): PerformanceAlerter {
    if (!PerformanceAlerter.instance) {
      PerformanceAlerter.instance = new PerformanceAlerter();
    }
    return PerformanceAlerter.instance;
  }

  checkPerformance() {
    const stats = performanceMonitor.getStats();
    const memUsage = process.memoryUsage();
    const alerts = [];

    // Check error rate
    if (stats.errorRate > this.alertThresholds.errorRate) {
      alerts.push({
        type: 'HIGH_ERROR_RATE',
        message: `Error rate is ${stats.errorRate.toFixed(2)}%, above threshold of ${this.alertThresholds.errorRate}%`,
        severity: 'critical',
        value: stats.errorRate,
        threshold: this.alertThresholds.errorRate
      });
    }

    // Check response time
    if (stats.averageResponseTime > this.alertThresholds.averageResponseTime) {
      alerts.push({
        type: 'SLOW_RESPONSE_TIME',
        message: `Average response time is ${stats.averageResponseTime.toFixed(2)}ms, above threshold of ${this.alertThresholds.averageResponseTime}ms`,
        severity: 'warning',
        value: stats.averageResponseTime,
        threshold: this.alertThresholds.averageResponseTime
      });
    }

    // Check memory usage
    if (memUsage.heapUsed > this.alertThresholds.memoryUsage) {
      alerts.push({
        type: 'HIGH_MEMORY_USAGE',
        message: `Memory usage is ${Math.round(memUsage.heapUsed / 1024 / 1024)}MB, above threshold of ${Math.round(this.alertThresholds.memoryUsage / 1024 / 1024)}MB`,
        severity: 'warning',
        value: memUsage.heapUsed,
        threshold: this.alertThresholds.memoryUsage
      });
    }

    // Check request volume
    if (stats.requestsPerMinute > this.alertThresholds.requestsPerMinute) {
      alerts.push({
        type: 'HIGH_REQUEST_VOLUME',
        message: `Request rate is ${stats.requestsPerMinute.toFixed(2)} requests/minute, above threshold of ${this.alertThresholds.requestsPerMinute}`,
        severity: 'info',
        value: stats.requestsPerMinute,
        threshold: this.alertThresholds.requestsPerMinute
      });
    }

    // Log alerts
    alerts.forEach(alert => {
      logger[alert.severity as keyof typeof logger](alert.message, {
        type: alert.type,
        value: alert.value,
        threshold: alert.threshold,
        timestamp: new Date().toISOString()
      });
    });

    return alerts;
  }
}

// Start periodic performance checks
const alerter = PerformanceAlerter.getInstance();
setInterval(() => {
  alerter.checkPerformance();
}, 60000); // Check every minute

// Graceful shutdown handling
process.on('SIGTERM', () => {
  logger.info('Performance monitoring shutting down gracefully...');
  // Export final metrics or clean up resources
  const finalStats = performanceMonitor.getStats();
  logger.info('Final performance stats', finalStats);
});

export default performanceMonitor;
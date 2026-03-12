import { Router, Request, Response } from 'express';
import { getHealthMetrics } from '../middleware/performanceMonitoring';

const router = Router();

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  version: string;
  environment: string;
  services: {
    database: ServiceStatus;
    redis: ServiceStatus;
    performance: PerformanceStatus;
  };
  system: SystemStatus;
}

interface ServiceStatus {
  status: 'up' | 'down' | 'degraded';
  responseTime?: number;
  error?: string;
  lastChecked: string;
}

interface PerformanceStatus extends ServiceStatus {
  metrics?: {
    requestsPerMinute: number;
    averageResponseTime: number;
    errorRate: number;
    memoryUsage: number;
  };
}

interface SystemStatus {
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  cpu: {
    user: number;
    system: number;
  };
  eventLoop: {
    delay: number;
  };
}

// Database health check
async function checkDatabase(): Promise<ServiceStatus> {
  const startTime = Date.now();
  try {
    // Import prisma dynamically to avoid circular dependencies
    const { prisma } = await import('../config/database');

    // Simple query to check database connectivity
    await prisma.$queryRaw`SELECT 1`;

    return {
      status: 'up',
      responseTime: Date.now() - startTime,
      lastChecked: new Date().toISOString()
    };
  } catch (error) {
    return {
      status: 'down',
      error: error instanceof Error ? error.message : 'Unknown database error',
      responseTime: Date.now() - startTime,
      lastChecked: new Date().toISOString()
    };
  }
}

// Redis health check
async function checkRedis(): Promise<ServiceStatus> {
  const startTime = Date.now();
  try {
    // Import redis client dynamically
    const { redis } = await import('../config/redis');

    // Ping Redis
    const result = await redis.ping();
    if (result === 'PONG') {
      return {
        status: 'up',
        responseTime: Date.now() - startTime,
        lastChecked: new Date().toISOString()
      };
    } else {
      return {
        status: 'down',
        error: 'Redis ping failed',
        responseTime: Date.now() - startTime,
        lastChecked: new Date().toISOString()
      };
    }
  } catch (error) {
    return {
      status: 'down',
      error: error instanceof Error ? error.message : 'Unknown Redis error',
      responseTime: Date.now() - startTime,
      lastChecked: new Date().toISOString()
    };
  }
}

// Performance health check
function checkPerformance(): PerformanceStatus {
  try {
    const healthMetrics = getHealthMetrics();

    // Determine status based on performance metrics
    let status: 'up' | 'down' | 'degraded' = 'up';

    if (healthMetrics.performance.errorRate > 5) {
      status = 'degraded';
    }

    if (healthMetrics.performance.errorRate > 10 ||
        healthMetrics.performance.averageResponseTime > 5000) {
      status = 'down';
    }

    return {
      status,
      lastChecked: new Date().toISOString(),
      metrics: {
        requestsPerMinute: healthMetrics.performance.requestsPerMinute,
        averageResponseTime: healthMetrics.performance.averageResponseTime,
        errorRate: healthMetrics.performance.errorRate,
        memoryUsage: healthMetrics.memory.heapUsed
      }
    };
  } catch (error) {
    return {
      status: 'down',
      error: error instanceof Error ? error.message : 'Performance monitoring error',
      lastChecked: new Date().toISOString()
    };
  }
}

// System status check
function getSystemStatus(): SystemStatus {
  const memUsage = process.memoryUsage();
  const cpuUsage = process.cpuUsage();

  return {
    memory: {
      used: memUsage.heapUsed,
      total: memUsage.heapTotal,
      percentage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100)
    },
    cpu: {
      user: cpuUsage.user,
      system: cpuUsage.system
    },
    eventLoop: {
      delay: 0 // Simplified for now
    }
  };
}

// Determine overall health status
function calculateOverallStatus(services: HealthStatus['services']): 'healthy' | 'degraded' | 'unhealthy' {
  const serviceStatuses = [
    services.database.status,
    services.redis.status,
    services.performance.status
  ];

  if (serviceStatuses.includes('down')) {
    return 'unhealthy';
  }

  if (serviceStatuses.includes('degraded')) {
    return 'degraded';
  }

  return 'healthy';
}

// Basic health check endpoint
router.get('/', async (req: Request, res: Response) => {
  try {
    res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      version: process.env.npm_package_version || '1.0.0'
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Detailed health check endpoint
router.get('/detailed', async (req: Request, res: Response) => {
  try {
    // Run all health checks concurrently
    const [databaseStatus, redisStatus] = await Promise.all([
      checkDatabase(),
      checkRedis()
    ]);

    const performanceStatus = checkPerformance();
    const systemStatus = getSystemStatus();

    const services = {
      database: databaseStatus,
      redis: redisStatus,
      performance: performanceStatus
    };

    const overallStatus = calculateOverallStatus(services);

    const healthStatus: HealthStatus = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      services,
      system: systemStatus
    };

    // Return appropriate HTTP status
    const httpStatus = overallStatus === 'healthy' ? 200 :
                      overallStatus === 'degraded' ? 200 : 503;

    res.status(httpStatus).json(healthStatus);
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Health check failed'
    });
  }
});

// Liveness probe (for Kubernetes)
router.get('/live', (req: Request, res: Response) => {
  // Simple check that the process is running
  res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString(),
    pid: process.pid
  });
});

// Readiness probe (for Kubernetes)
router.get('/ready', async (req: Request, res: Response) => {
  try {
    // Check critical dependencies
    const [dbStatus, redisStatus] = await Promise.all([
      checkDatabase(),
      checkRedis()
    ]);

    const isReady = dbStatus.status === 'up' && redisStatus.status === 'up';

    if (isReady) {
      res.status(200).json({
        status: 'ready',
        timestamp: new Date().toISOString(),
        checks: {
          database: dbStatus.status,
          redis: redisStatus.status
        }
      });
    } else {
      res.status(503).json({
        status: 'not-ready',
        timestamp: new Date().toISOString(),
        checks: {
          database: dbStatus.status,
          redis: redisStatus.status
        }
      });
    }
  } catch (error) {
    res.status(503).json({
      status: 'not-ready',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Readiness check failed'
    });
  }
});

// Metrics endpoint for Prometheus
router.get('/metrics', (req: Request, res: Response) => {
  try {
    const healthMetrics = getHealthMetrics();

    // Convert to Prometheus format
    const metrics = [
      `# HELP app_uptime_seconds Application uptime in seconds`,
      `# TYPE app_uptime_seconds counter`,
      `app_uptime_seconds ${process.uptime()}`,
      ``,
      `# HELP app_memory_usage_bytes Memory usage in bytes`,
      `# TYPE app_memory_usage_bytes gauge`,
      `app_memory_usage_bytes{type="heap_used"} ${healthMetrics.memory.heapUsed}`,
      `app_memory_usage_bytes{type="heap_total"} ${healthMetrics.memory.heapTotal}`,
      `app_memory_usage_bytes{type="external"} ${healthMetrics.memory.external}`,
      `app_memory_usage_bytes{type="rss"} ${healthMetrics.memory.rss}`,
      ``,
      `# HELP app_cpu_usage_microseconds CPU usage in microseconds`,
      `# TYPE app_cpu_usage_microseconds counter`,
      `app_cpu_usage_microseconds{type="user"} ${healthMetrics.cpu.user}`,
      `app_cpu_usage_microseconds{type="system"} ${healthMetrics.cpu.system}`,
      ``,
      `# HELP app_performance_requests_per_minute Requests per minute`,
      `# TYPE app_performance_requests_per_minute gauge`,
      `app_performance_requests_per_minute ${healthMetrics.performance.requestsPerMinute}`,
      ``,
      `# HELP app_performance_avg_response_time_ms Average response time in milliseconds`,
      `# TYPE app_performance_avg_response_time_ms gauge`,
      `app_performance_avg_response_time_ms ${healthMetrics.performance.averageResponseTime}`,
      ``,
      `# HELP app_performance_error_rate_percent Error rate percentage`,
      `# TYPE app_performance_error_rate_percent gauge`,
      `app_performance_error_rate_percent ${healthMetrics.performance.errorRate}`
    ].join('\n');

    res.set('Content-Type', 'text/plain');
    res.send(metrics);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to generate metrics',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
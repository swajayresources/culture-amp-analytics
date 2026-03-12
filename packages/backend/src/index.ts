import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

import { config, derivedConfig } from './config/environment';
import { logger } from './utils/logger';
import { prisma } from './config/database';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { requestLogger } from './middleware/requestLogger';
import { authRouter } from './routes/auth';
import { surveysRouter } from './routes/surveys';
import { analyticsRouter } from './routes/analytics';
import { usersRouter } from './routes/users';
import { organizationsRouter } from './routes/organizations';
import { aiInsightsRouter } from './routes/aiInsights';
import { aiAnalyticsRouter } from './routes/aiAnalytics';
import healthRouter from './routes/health';
import { setupSwagger } from './config/swagger';
import { setupWebSocket } from './config/websocket';
import { setupScheduledJobs } from './config/jobs';
import { aiCache } from './services/aiCache';
import { batchProcessor } from './services/batchProcessor';

class App {
  public app: express.Application;
  public server: any;
  public io: SocketIOServer;

  constructor() {
    this.app = express();
    this.server = createServer(this.app);
    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
    this.setupWebSocket();
    this.setupSwagger();
  }

  private setupMiddleware(): void {
    // Security middleware
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"],
        },
      },
      crossOriginEmbedderPolicy: false
    }));

    // CORS configuration
    this.app.use(cors({
      origin: derivedConfig.cors.origins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
    }));

    // Rate limiting
    const limiter = rateLimit({
      windowMs: derivedConfig.rateLimit.windowMs,
      max: derivedConfig.rateLimit.maxRequests,
      message: {
        error: 'Too many requests from this IP, please try again later.',
        retryAfter: Math.ceil(derivedConfig.rateLimit.windowMs / 1000)
      },
      standardHeaders: true,
      legacyHeaders: false,
      skip: (req) => {
        // Skip rate limiting for health checks and admin users
        return req.path === '/health' || req.path === '/api/health';
      }
    });
    this.app.use(limiter);

    // Body parsing middleware
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Compression
    this.app.use(compression());

    // Request logging
    if (config.NODE_ENV === 'development') {
      this.app.use(morgan('dev'));
    }
    this.app.use(requestLogger);

    // Trust proxy (for Heroku, AWS ELB, etc.)
    this.app.set('trust proxy', 1);
  }

  private setupRoutes(): void {
    // Health check endpoints (before auth)
    this.app.use('/health', healthRouter);
    this.app.use('/api/health', healthRouter);

    // API routes
    this.app.use('/api/auth', authRouter);
    this.app.use('/api/surveys', surveysRouter);
    this.app.use('/api/analytics', analyticsRouter);
    this.app.use('/api/users', usersRouter);
    this.app.use('/api/organizations', organizationsRouter);
    this.app.use('/api/ai-insights', aiInsightsRouter);
    this.app.use('/api/ai-analytics', aiAnalyticsRouter);

    // API root
    this.app.get('/api', (req, res) => {
      res.json({
        message: 'Culture Amp Analytics Dashboard API',
        version: '1.0.0',
        documentation: '/api-docs',
        endpoints: {
          auth: '/api/auth',
          surveys: '/api/surveys',
          analytics: '/api/analytics',
          users: '/api/users',
          organizations: '/api/organizations',
          aiInsights: '/api/ai-insights',
          aiAnalytics: '/api/ai-analytics'
        }
      });
    });

    // Root endpoint
    this.app.get('/', (req, res) => {
      res.json({
        message: 'Culture Amp Analytics Dashboard API',
        status: 'running',
        documentation: '/api-docs'
      });
    });
  }

  private setupErrorHandling(): void {
    // 404 handler (must be before error handler)
    this.app.use(notFoundHandler);

    // Global error handler (must be last)
    this.app.use(errorHandler);
  }

  private setupWebSocket(): void {
    this.io = setupWebSocket(this.server);
  }

  private setupSwagger(): void {
    setupSwagger(this.app);
  }

  public async start(): Promise<void> {
    try {
      // Test database connection
      await prisma.$connect();
      logger.info('Connected to database successfully');

      // Initialize AI services
      await aiCache.initialize();
      logger.info('AI cache initialized');

      await batchProcessor.start();
      logger.info('AI batch processor started');

      // Setup scheduled jobs
      setupScheduledJobs();
      logger.info('Scheduled jobs initialized');

      // Start server
      const port = config.PORT;
      this.server.listen(port, '0.0.0.0', () => {
        logger.info(`🚀 Server running on port ${port}`);
        logger.info(`📚 API Documentation available at http://localhost:${port}/api-docs`);
        logger.info(`🏥 Health check available at http://localhost:${port}/health`);

        if (config.NODE_ENV === 'development') {
          logger.info(`🔧 Environment: ${config.NODE_ENV}`);
          logger.info(`🗄️  Database: ${derivedConfig.database.url.split('@')[1] || 'connected'}`);
        }
      });

      // Graceful shutdown handling
      this.setupGracefulShutdown();

    } catch (error) {
      logger.error('Failed to start server:', error);
      process.exit(1);
    }
  }

  private setupGracefulShutdown(): void {
    const gracefulShutdown = async (signal: string) => {
      logger.info(`Received ${signal}. Starting graceful shutdown...`);

      this.server.close(async () => {
        logger.info('HTTP server closed');

        try {
          // Stop AI services
          await batchProcessor.stop();
          logger.info('AI batch processor stopped');

          await aiCache.disconnect();
          logger.info('AI cache disconnected');

          // Close database connection
          await prisma.$disconnect();
          logger.info('Database connection closed');

          // Close WebSocket connections
          this.io.close();
          logger.info('WebSocket server closed');

          logger.info('Graceful shutdown completed');
          process.exit(0);
        } catch (error) {
          logger.error('Error during graceful shutdown:', error);
          process.exit(1);
        }
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error('Forcing shutdown after 10 seconds...');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
      process.exit(1);
    });
  }
}

// Start the application
const app = new App();
app.start().catch((error) => {
  logger.error('Failed to start application:', error);
  process.exit(1);
});

export { app };
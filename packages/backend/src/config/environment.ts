import { cleanEnv, str, num, bool, url } from 'envalid';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export const config = cleanEnv(process.env, {
  // Application
  NODE_ENV: str({ choices: ['development', 'test', 'production'], default: 'development' }),
  PORT: num({ default: 3001 }),

  // Database
  DATABASE_URL: str({ desc: 'PostgreSQL connection string' }),

  // Redis
  REDIS_URL: str({ default: 'redis://localhost:6379' }),
  REDIS_PREFIX: str({ default: 'culture_amp:' }),

  // JWT & Authentication
  JWT_SECRET: str({ desc: 'Secret key for JWT tokens' }),
  JWT_EXPIRES_IN: str({ default: '24h' }),
  JWT_REFRESH_EXPIRES_IN: str({ default: '7d' }),

  // Session
  SESSION_SECRET: str({ desc: 'Session secret key' }),

  // Password hashing
  BCRYPT_ROUNDS: num({ default: 12 }),

  // AI Integration
  ANTHROPIC_API_KEY: str({ desc: 'Anthropic Claude API key' }),
  AI_MODEL: str({ default: 'claude-3-sonnet-20240229' }),
  AI_MAX_TOKENS: num({ default: 4096 }),
  AI_TEMPERATURE: num({ default: 0.3 }),

  // File Storage
  UPLOAD_MAX_SIZE: num({ default: 10485760 }), // 10MB
  UPLOAD_ALLOWED_TYPES: str({ default: 'image/jpeg,image/png,image/gif,application/pdf' }),
  STORAGE_PROVIDER: str({ choices: ['local', 's3', 'gcs'], default: 'local' }),
  STORAGE_PATH: str({ default: './uploads' }),

  // AWS S3 (optional)
  AWS_ACCESS_KEY_ID: str({ default: '' }),
  AWS_SECRET_ACCESS_KEY: str({ default: '' }),
  AWS_REGION: str({ default: 'us-west-2' }),
  AWS_S3_BUCKET: str({ default: '' }),

  // Email
  EMAIL_PROVIDER: str({ choices: ['smtp', 'sendgrid', 'mailgun'], default: 'smtp' }),
  SMTP_HOST: str({ default: 'smtp.gmail.com' }),
  SMTP_PORT: num({ default: 587 }),
  SMTP_SECURE: bool({ default: false }),
  SMTP_USER: str({ default: '' }),
  SMTP_PASSWORD: str({ default: '' }),
  FROM_EMAIL: str({ default: 'noreply@cultureamp-analytics.com' }),

  // Frontend
  FRONTEND_URL: url({ default: 'http://localhost:3000' }),

  // Logging
  LOG_LEVEL: str({ choices: ['error', 'warn', 'info', 'debug'], default: 'info' }),
  LOG_FORMAT: str({ choices: ['json', 'combined', 'dev'], default: 'combined' }),

  // External Services
  SENTRY_DSN: str({ default: '' }),
  DATADOG_API_KEY: str({ default: '' }),

  // Monitoring
  ENABLE_METRICS: bool({ default: true }),
  METRICS_PORT: num({ default: 9090 }),
  HEALTH_CHECK_TIMEOUT: num({ default: 5000 }),
  HEALTH_CHECK_INTERVAL: num({ default: 30000 }),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: num({ default: 900000 }), // 15 minutes
  RATE_LIMIT_MAX_REQUESTS: num({ default: 100 }),
  RATE_LIMIT_SKIP_SUCCESSFUL: bool({ default: true }),

  // Development
  ENABLE_SWAGGER_UI: bool({ default: true }),
  ENABLE_DEBUG_ROUTES: bool({ default: false }),
  ENABLE_CORS_DEBUG: bool({ default: false }),

  // Database Seeding
  AUTO_SEED_DATABASE: bool({ default: false }),
  SEED_ADMIN_EMAIL: str({ default: 'admin@cultureamp.com' }),
  SEED_ADMIN_PASSWORD: str({ default: 'admin123' }),

  // Feature Flags
  FEATURE_AI_INSIGHTS: bool({ default: true }),
  FEATURE_REAL_TIME_UPDATES: bool({ default: true }),
  FEATURE_PDF_EXPORTS: bool({ default: true }),
  FEATURE_ADVANCED_ANALYTICS: bool({ default: true }),
  FEATURE_EMPLOYEE_SEGMENTATION: bool({ default: true }),

  // Cache TTL (seconds)
  CACHE_TTL_SURVEYS: num({ default: 3600 }), // 1 hour
  CACHE_TTL_ANALYTICS: num({ default: 1800 }), // 30 minutes
  CACHE_TTL_REPORTS: num({ default: 7200 }), // 2 hours

  // Background Jobs
  JOB_CONCURRENCY: num({ default: 5 }),
  JOB_MAX_RETRY_ATTEMPTS: num({ default: 3 }),
  JOB_BACKOFF_DELAY: num({ default: 5000 }),
});

// Derived configuration
export const derivedConfig = {
  // CORS origins
  cors: {
    origins: config.NODE_ENV === 'production'
      ? [config.FRONTEND_URL]
      : [config.FRONTEND_URL, 'http://localhost:3000', 'http://127.0.0.1:3000']
  },

  // Database configuration
  database: {
    url: config.DATABASE_URL,
    maxConnections: config.NODE_ENV === 'production' ? 20 : 10,
    timeout: 30000,
  },

  // Redis configuration
  redis: {
    url: config.REDIS_URL,
    prefix: config.REDIS_PREFIX,
    keyPrefix: config.REDIS_PREFIX,
  },

  // Rate limiting
  rateLimit: {
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    maxRequests: config.RATE_LIMIT_MAX_REQUESTS,
    skipSuccessful: config.RATE_LIMIT_SKIP_SUCCESSFUL,
  },

  // JWT configuration
  jwt: {
    secret: config.JWT_SECRET,
    expiresIn: config.JWT_EXPIRES_IN,
    refreshExpiresIn: config.JWT_REFRESH_EXPIRES_IN,
    algorithm: 'HS256' as const,
  },

  // AI configuration
  ai: {
    apiKey: config.ANTHROPIC_API_KEY,
    model: config.AI_MODEL,
    maxTokens: config.AI_MAX_TOKENS,
    temperature: config.AI_TEMPERATURE,
  },

  // File upload configuration
  upload: {
    maxSize: config.UPLOAD_MAX_SIZE,
    allowedTypes: config.UPLOAD_ALLOWED_TYPES.split(','),
    storageProvider: config.STORAGE_PROVIDER,
    storagePath: config.STORAGE_PATH,
  },

  // Email configuration
  email: {
    provider: config.EMAIL_PROVIDER,
    smtp: {
      host: config.SMTP_HOST,
      port: config.SMTP_PORT,
      secure: config.SMTP_SECURE,
      auth: {
        user: config.SMTP_USER,
        pass: config.SMTP_PASSWORD,
      },
    },
    from: config.FROM_EMAIL,
  },

  // Cache TTL configuration
  cache: {
    surveys: config.CACHE_TTL_SURVEYS,
    analytics: config.CACHE_TTL_ANALYTICS,
    reports: config.CACHE_TTL_REPORTS,
  },

  // Background job configuration
  jobs: {
    concurrency: config.JOB_CONCURRENCY,
    maxRetryAttempts: config.JOB_MAX_RETRY_ATTEMPTS,
    backoffDelay: config.JOB_BACKOFF_DELAY,
  },

  // Feature flags
  features: {
    aiInsights: config.FEATURE_AI_INSIGHTS,
    realTimeUpdates: config.FEATURE_REAL_TIME_UPDATES,
    pdfExports: config.FEATURE_PDF_EXPORTS,
    advancedAnalytics: config.FEATURE_ADVANCED_ANALYTICS,
    employeeSegmentation: config.FEATURE_EMPLOYEE_SEGMENTATION,
  },
};

// Export merged configuration
export { config as default };

// Type definitions for configuration
export type Config = typeof config;
export type DerivedConfig = typeof derivedConfig;

// Environment helpers
export const isDevelopment = config.NODE_ENV === 'development';
export const isProduction = config.NODE_ENV === 'production';
export const isTest = config.NODE_ENV === 'test';
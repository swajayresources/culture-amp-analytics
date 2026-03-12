import { EventEmitter } from 'events';
import { prisma } from '../config/database';
import { logger } from '../utils/logger';
import { aiAnalyticsService } from './aiAnalyticsService';
import { config } from '../config/environment';
import { Redis } from 'ioredis';

export interface BatchJob {
  id: string;
  type: 'sentiment_analysis' | 'survey_insights' | 'engagement_risk' | 'response_quality' | 'manager_recommendations';
  priority: 'low' | 'medium' | 'high' | 'critical';
  data: any;
  organizationId: string;
  userId?: string;
  surveyId?: string;
  createdAt: Date;
  scheduledAt?: Date;
  attempts: number;
  maxAttempts: number;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  error?: string;
  result?: any;
  estimatedDuration?: number;
  progress?: number;
}

export interface BatchProcessorOptions {
  concurrency: number;
  retryDelay: number;
  maxRetries: number;
  queueName: string;
  processingTimeout: number;
}

export interface JobProgress {
  jobId: string;
  progress: number;
  status: string;
  message?: string;
  estimatedTimeRemaining?: number;
}

export class BatchProcessor extends EventEmitter {
  private static instance: BatchProcessor;
  private redis: Redis;
  private jobs: Map<string, BatchJob> = new Map();
  private processing: Set<string> = new Set();
  private workers: Promise<void>[] = [];
  private isRunning = false;
  private options: BatchProcessorOptions;

  private constructor(options: Partial<BatchProcessorOptions> = {}) {
    super();

    this.options = {
      concurrency: options.concurrency || config.JOB_CONCURRENCY || 3,
      retryDelay: options.retryDelay || config.JOB_BACKOFF_DELAY || 5000,
      maxRetries: options.maxRetries || config.JOB_MAX_RETRY_ATTEMPTS || 3,
      queueName: options.queueName || 'ai_analytics_queue',
      processingTimeout: options.processingTimeout || 5 * 60 * 1000, // 5 minutes
    };

    // Initialize Redis for job persistence and coordination
    this.redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      db: 1, // Use separate database for job queue
      retryDelayOnFailover: 1000,
      maxRetriesPerRequest: 3,
      lazyConnect: true,
    });

    this.redis.on('error', (error) => {
      logger.error('Redis connection error in BatchProcessor', { error });
    });
  }

  public static getInstance(options?: Partial<BatchProcessorOptions>): BatchProcessor {
    if (!BatchProcessor.instance) {
      BatchProcessor.instance = new BatchProcessor(options);
    }
    return BatchProcessor.instance;
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('BatchProcessor is already running');
      return;
    }

    try {
      await this.redis.connect();

      // Recover pending jobs from Redis
      await this.recoverPendingJobs();

      // Start worker processes
      for (let i = 0; i < this.options.concurrency; i++) {
        this.workers.push(this.startWorker(i));
      }

      this.isRunning = true;
      logger.info('BatchProcessor started', {
        concurrency: this.options.concurrency,
        queueName: this.options.queueName,
      });

      this.emit('started');
    } catch (error) {
      logger.error('Failed to start BatchProcessor', { error });
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunning) return;

    this.isRunning = false;

    // Wait for current jobs to complete
    const timeout = 30000; // 30 seconds
    const start = Date.now();

    while (this.processing.size > 0 && Date.now() - start < timeout) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Disconnect Redis
    this.redis.disconnect();

    logger.info('BatchProcessor stopped', {
      pendingJobs: this.jobs.size,
      processingJobs: this.processing.size,
    });

    this.emit('stopped');
  }

  async addJob(
    type: BatchJob['type'],
    data: any,
    options: {
      organizationId: string;
      userId?: string;
      surveyId?: string;
      priority?: BatchJob['priority'];
      scheduledAt?: Date;
      maxAttempts?: number;
    }
  ): Promise<string> {
    const jobId = this.generateJobId();
    const job: BatchJob = {
      id: jobId,
      type,
      data,
      organizationId: options.organizationId,
      userId: options.userId,
      surveyId: options.surveyId,
      priority: options.priority || 'medium',
      createdAt: new Date(),
      scheduledAt: options.scheduledAt,
      attempts: 0,
      maxAttempts: options.maxAttempts || this.options.maxRetries,
      status: 'pending',
      estimatedDuration: this.estimateJobDuration(type, data),
    };

    // Store job in memory and Redis
    this.jobs.set(jobId, job);
    await this.persistJob(job);

    logger.info('Job added to queue', {
      jobId,
      type,
      priority: job.priority,
      organizationId: options.organizationId,
      estimatedDuration: job.estimatedDuration,
    });

    this.emit('jobAdded', job);
    return jobId;
  }

  async getJob(jobId: string): Promise<BatchJob | null> {
    const job = this.jobs.get(jobId);
    if (job) return job;

    // Try to load from Redis
    return await this.loadJobFromRedis(jobId);
  }

  async getJobsByOrganization(organizationId: string): Promise<BatchJob[]> {
    const jobs = Array.from(this.jobs.values()).filter(job =>
      job.organizationId === organizationId
    );

    // Also load from Redis for completed jobs
    const redisKeys = await this.redis.keys(`${this.options.queueName}:job:*:${organizationId}`);
    for (const key of redisKeys) {
      const jobData = await this.redis.hgetall(key);
      if (jobData && jobData.id && !this.jobs.has(jobData.id)) {
        jobs.push(this.deserializeJob(jobData));
      }
    }

    return jobs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async cancelJob(jobId: string): Promise<boolean> {
    const job = this.jobs.get(jobId);
    if (!job) return false;

    if (job.status === 'processing') {
      logger.warn('Cannot cancel job that is currently processing', { jobId });
      return false;
    }

    job.status = 'cancelled';
    await this.persistJob(job);

    logger.info('Job cancelled', { jobId, type: job.type });
    this.emit('jobCancelled', job);
    return true;
  }

  async retryJob(jobId: string): Promise<boolean> {
    const job = this.jobs.get(jobId);
    if (!job) return false;

    if (job.status !== 'failed') {
      logger.warn('Can only retry failed jobs', { jobId, currentStatus: job.status });
      return false;
    }

    job.status = 'pending';
    job.attempts = 0;
    job.error = undefined;
    job.progress = 0;

    await this.persistJob(job);

    logger.info('Job queued for retry', { jobId, type: job.type });
    this.emit('jobRetry', job);
    return true;
  }

  getQueueStats() {
    const stats = {
      total: this.jobs.size,
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0,
      cancelled: 0,
    };

    for (const job of this.jobs.values()) {
      stats[job.status]++;
    }

    return {
      ...stats,
      workers: this.options.concurrency,
      activeWorkers: this.processing.size,
    };
  }

  private async startWorker(workerId: number): Promise<void> {
    logger.info(`Starting worker ${workerId}`);

    while (this.isRunning) {
      try {
        const job = await this.getNextJob();
        if (!job) {
          // No jobs available, wait a bit
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
        }

        await this.processJob(job, workerId);
      } catch (error) {
        logger.error(`Worker ${workerId} error`, { error });
        await new Promise(resolve => setTimeout(resolve, 5000)); // Back off on error
      }
    }

    logger.info(`Worker ${workerId} stopped`);
  }

  private async getNextJob(): Promise<BatchJob | null> {
    const priorityOrder = ['critical', 'high', 'medium', 'low'];

    for (const priority of priorityOrder) {
      for (const [jobId, job] of this.jobs.entries()) {
        if (
          job.status === 'pending' &&
          job.priority === priority &&
          !this.processing.has(jobId) &&
          (!job.scheduledAt || job.scheduledAt <= new Date())
        ) {
          return job;
        }
      }
    }

    return null;
  }

  private async processJob(job: BatchJob, workerId: number): Promise<void> {
    const startTime = Date.now();
    this.processing.add(job.id);
    job.status = 'processing';
    job.attempts++;
    job.progress = 0;

    await this.persistJob(job);

    logger.info('Processing job', {
      jobId: job.id,
      type: job.type,
      workerId,
      attempt: job.attempts,
      maxAttempts: job.maxAttempts,
    });

    this.emit('jobStarted', job);

    try {
      // Set timeout for job processing
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Job processing timeout')), this.options.processingTimeout)
      );

      const processingPromise = this.executeJob(job);

      const result = await Promise.race([processingPromise, timeoutPromise]);

      // Job completed successfully
      job.status = 'completed';
      job.result = result;
      job.progress = 100;

      const processingTime = Date.now() - startTime;
      logger.info('Job completed successfully', {
        jobId: job.id,
        type: job.type,
        processingTime,
        workerId,
      });

      this.emit('jobCompleted', job, result);

    } catch (error) {
      const processingTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      logger.error('Job processing failed', {
        jobId: job.id,
        type: job.type,
        error: errorMessage,
        attempt: job.attempts,
        maxAttempts: job.maxAttempts,
        processingTime,
        workerId,
      });

      if (job.attempts >= job.maxAttempts) {
        job.status = 'failed';
        job.error = errorMessage;
        this.emit('jobFailed', job, error);
      } else {
        job.status = 'pending';
        // Exponential backoff
        job.scheduledAt = new Date(Date.now() + this.options.retryDelay * Math.pow(2, job.attempts - 1));
        this.emit('jobRetrying', job, error);
      }
    } finally {
      this.processing.delete(job.id);
      await this.persistJob(job);
    }
  }

  private async executeJob(job: BatchJob): Promise<any> {
    const updateProgress = (progress: number, message?: string) => {
      job.progress = Math.min(100, Math.max(0, progress));
      this.emit('jobProgress', { jobId: job.id, progress: job.progress, status: job.status, message });
    };

    updateProgress(10, 'Initializing job');

    switch (job.type) {
      case 'sentiment_analysis':
        updateProgress(20, 'Analyzing sentiment');
        return await aiAnalyticsService.analyzeSentiment(
          job.data.responses,
          job.data.context,
          {
            cacheKey: `sentiment_${job.id}`,
            cacheTTL: 30 * 60 * 1000, // 30 minutes
          }
        );

      case 'survey_insights':
        updateProgress(20, 'Generating survey insights');
        return await aiAnalyticsService.generateSurveyInsights(
          job.data.surveyId,
          job.data.context,
          {
            cacheKey: `insights_${job.id}`,
            cacheTTL: 60 * 60 * 1000, // 1 hour
          }
        );

      case 'engagement_risk':
        updateProgress(20, 'Predicting engagement risk');
        return await aiAnalyticsService.predictEngagementRisk(
          job.data.organizationId,
          job.data.departmentId,
          {
            cacheKey: `risk_${job.id}`,
            cacheTTL: 4 * 60 * 60 * 1000, // 4 hours
          }
        );

      case 'response_quality':
        updateProgress(20, 'Assessing response quality');
        return await aiAnalyticsService.assessResponseQuality(
          job.data.surveyId,
          {
            cacheKey: `quality_${job.id}`,
            cacheTTL: 2 * 60 * 60 * 1000, // 2 hours
          }
        );

      case 'manager_recommendations':
        updateProgress(20, 'Generating manager recommendations');
        return await aiAnalyticsService.generateManagerRecommendations(
          job.data.managerId,
          {
            cacheKey: `manager_${job.id}`,
            cacheTTL: 24 * 60 * 60 * 1000, // 24 hours
          }
        );

      default:
        throw new Error(`Unknown job type: ${job.type}`);
    }
  }

  private generateJobId(): string {
    return `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private estimateJobDuration(type: BatchJob['type'], data: any): number {
    // Estimated duration in milliseconds based on job type and data size
    const baseTimes = {
      sentiment_analysis: 30000, // 30 seconds base
      survey_insights: 45000,    // 45 seconds base
      engagement_risk: 60000,    // 60 seconds base
      response_quality: 25000,   // 25 seconds base
      manager_recommendations: 35000, // 35 seconds base
    };

    const baseTime = baseTimes[type] || 30000;

    // Adjust based on data size
    let multiplier = 1;
    if (type === 'sentiment_analysis' && data.responses) {
      multiplier = Math.max(1, data.responses.length / 10);
    } else if (type === 'survey_insights' && data.responseCount) {
      multiplier = Math.max(1, data.responseCount / 50);
    }

    return Math.round(baseTime * multiplier);
  }

  private async persistJob(job: BatchJob): Promise<void> {
    const key = `${this.options.queueName}:job:${job.id}`;
    const serialized = this.serializeJob(job);

    try {
      await this.redis.hmset(key, serialized);
      await this.redis.expire(key, 7 * 24 * 60 * 60); // Expire after 7 days
    } catch (error) {
      logger.error('Failed to persist job to Redis', { jobId: job.id, error });
    }
  }

  private async loadJobFromRedis(jobId: string): Promise<BatchJob | null> {
    const key = `${this.options.queueName}:job:${jobId}`;

    try {
      const jobData = await this.redis.hgetall(key);
      return jobData && jobData.id ? this.deserializeJob(jobData) : null;
    } catch (error) {
      logger.error('Failed to load job from Redis', { jobId, error });
      return null;
    }
  }

  private async recoverPendingJobs(): Promise<void> {
    try {
      const keys = await this.redis.keys(`${this.options.queueName}:job:*`);
      let recoveredCount = 0;

      for (const key of keys) {
        const jobData = await this.redis.hgetall(key);
        if (jobData && jobData.id) {
          const job = this.deserializeJob(jobData);
          if (job.status === 'processing') {
            // Mark processing jobs as pending for retry
            job.status = 'pending';
            job.attempts = Math.max(0, job.attempts - 1);
          }

          if (job.status === 'pending') {
            this.jobs.set(job.id, job);
            recoveredCount++;
          }
        }
      }

      if (recoveredCount > 0) {
        logger.info('Recovered pending jobs from Redis', { count: recoveredCount });
      }
    } catch (error) {
      logger.error('Failed to recover jobs from Redis', { error });
    }
  }

  private serializeJob(job: BatchJob): Record<string, string> {
    return {
      id: job.id,
      type: job.type,
      priority: job.priority,
      data: JSON.stringify(job.data),
      organizationId: job.organizationId,
      userId: job.userId || '',
      surveyId: job.surveyId || '',
      createdAt: job.createdAt.toISOString(),
      scheduledAt: job.scheduledAt?.toISOString() || '',
      attempts: job.attempts.toString(),
      maxAttempts: job.maxAttempts.toString(),
      status: job.status,
      error: job.error || '',
      result: job.result ? JSON.stringify(job.result) : '',
      estimatedDuration: job.estimatedDuration?.toString() || '0',
      progress: job.progress?.toString() || '0',
    };
  }

  private deserializeJob(data: Record<string, string>): BatchJob {
    return {
      id: data.id,
      type: data.type as BatchJob['type'],
      priority: data.priority as BatchJob['priority'],
      data: JSON.parse(data.data || '{}'),
      organizationId: data.organizationId,
      userId: data.userId || undefined,
      surveyId: data.surveyId || undefined,
      createdAt: new Date(data.createdAt),
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
      attempts: parseInt(data.attempts || '0'),
      maxAttempts: parseInt(data.maxAttempts || '3'),
      status: data.status as BatchJob['status'],
      error: data.error || undefined,
      result: data.result ? JSON.parse(data.result) : undefined,
      estimatedDuration: parseInt(data.estimatedDuration || '0'),
      progress: parseInt(data.progress || '0'),
    };
  }
}

export const batchProcessor = BatchProcessor.getInstance();
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { logger } from '../utils/logger';
import {
  authenticate,
  requireMinimumRole,
  AuthenticatedRequest,
} from '../middleware/auth';
import {
  ValidationError,
  NotFoundError,
  asyncHandler,
} from '../middleware/errorHandler';
import { aiAnalyticsService } from '../services/aiAnalyticsService';
import { batchProcessor } from '../services/batchProcessor';
import { aiMonitoring } from '../services/aiMonitoring';
import { dataAnonymizer } from '../services/dataAnonymizer';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Validation schemas
const sentimentAnalysisSchema = z.object({
  responses: z.array(z.string().min(10)),
  context: z.object({
    surveyTitle: z.string().optional(),
    surveyCategory: z.string().optional(),
    departmentName: z.string().optional(),
  }).optional(),
  options: z.object({
    priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
    async: z.boolean().default(false),
  }).default({}),
});

const surveyInsightsSchema = z.object({
  surveyId: z.string().uuid(),
  options: z.object({
    priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
    async: z.boolean().default(false),
  }).default({}),
});

const engagementRiskSchema = z.object({
  departmentId: z.string().uuid().optional(),
  options: z.object({
    priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
    async: z.boolean().default(false),
  }).default({}),
});

const responseQualitySchema = z.object({
  surveyId: z.string().uuid(),
  options: z.object({
    priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
    async: z.boolean().default(false),
  }).default({}),
});

const managerRecommendationsSchema = z.object({
  managerId: z.string().uuid().optional(),
  options: z.object({
    priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
    async: z.boolean().default(false),
  }).default({}),
});

/**
 * @swagger
 * /api/ai-analytics/sentiment:
 *   post:
 *     summary: Analyze sentiment of text responses
 *     tags: [AI Analytics]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               responses:
 *                 type: array
 *                 items:
 *                   type: string
 *               context:
 *                 type: object
 *                 properties:
 *                   surveyTitle:
 *                     type: string
 *                   surveyCategory:
 *                     type: string
 *                   departmentName:
 *                     type: string
 *               options:
 *                 type: object
 *                 properties:
 *                   priority:
 *                     type: string
 *                     enum: [low, medium, high, critical]
 *                   async:
 *                     type: boolean
 *     responses:
 *       200:
 *         description: Sentiment analysis results
 *       202:
 *         description: Analysis job queued (async mode)
 */
router.post('/sentiment', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { responses, context, options } = sentimentAnalysisSchema.parse(req.body);
  const startTime = Date.now();

  try {
    // Check rate limits and permissions
    await validateAIRequest(req.user!.organizationId, 'sentiment_analysis');

    // Anonymize responses for privacy protection
    const anonymizationResult = dataAnonymizer.anonymizeTextResponses(responses, {
      preserveLength: true,
      preservePatterns: ['sentiment'],
    });

    const enhancedContext = {
      ...context,
      organizationName: 'Organization', // Anonymized
      responseCount: responses.length,
    };

    if (options.async || responses.length > 50) {
      // Queue for batch processing
      const jobId = await batchProcessor.addJob('sentiment_analysis', {
        responses: anonymizationResult.data,
        context: enhancedContext,
      }, {
        organizationId: req.user!.organizationId,
        userId: req.user!.id,
        priority: options.priority,
      });

      logger.info('Sentiment analysis job queued', {
        jobId,
        responseCount: responses.length,
        organizationId: req.user!.organizationId,
        userId: req.user!.id,
      });

      return res.status(202).json({
        message: 'Sentiment analysis job queued',
        jobId,
        estimatedCompletion: new Date(Date.now() + 60000), // 1 minute estimate
        trackingUrl: `/api/ai-analytics/jobs/${jobId}`,
      });
    }

    // Process synchronously
    const result = await aiAnalyticsService.analyzeSentiment(
      anonymizationResult.data,
      enhancedContext
    );

    const duration = Date.now() - startTime;

    // Record metrics
    aiMonitoring.recordRequest(
      req.user!.organizationId,
      'sentiment_analysis',
      duration,
      result.tokensUsed || 0,
      true
    );

    logger.info('Sentiment analysis completed', {
      responseCount: responses.length,
      organizationId: req.user!.organizationId,
      userId: req.user!.id,
      duration,
      overallSentiment: result.overallSentiment.label,
    });

    res.json({
      ...result,
      metadata: {
        processingTime: duration,
        anonymizationApplied: true,
        responseCount: responses.length,
      },
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    aiMonitoring.recordRequest(
      req.user!.organizationId,
      'sentiment_analysis',
      duration,
      0,
      false,
      error instanceof Error ? error.message : 'Unknown error'
    );

    logger.error('Sentiment analysis failed', {
      error: error instanceof Error ? error.message : 'Unknown error',
      organizationId: req.user!.organizationId,
      userId: req.user!.id,
      responseCount: responses.length,
      duration,
    });

    throw error;
  }
}));

/**
 * @swagger
 * /api/ai-analytics/survey-insights:
 *   post:
 *     summary: Generate comprehensive survey insights
 *     tags: [AI Analytics]
 *     security:
 *       - bearerAuth: []
 */
router.post('/survey-insights', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { surveyId, options } = surveyInsightsSchema.parse(req.body);
  const startTime = Date.now();

  try {
    // Verify survey access
    const survey = await prisma.survey.findFirst({
      where: {
        id: surveyId,
        organizationId: req.user!.organizationId,
      },
      include: {
        _count: {
          select: {
            surveyResponses: { where: { status: 'SUBMITTED' } },
          },
        },
      },
    });

    if (!survey) {
      throw new NotFoundError('Survey not found');
    }

    if (survey._count.surveyResponses < 5) {
      throw new ValidationError('Survey needs at least 5 responses for meaningful insights');
    }

    await validateAIRequest(req.user!.organizationId, 'survey_insights');

    if (options.async || survey._count.surveyResponses > 100) {
      // Queue for batch processing
      const jobId = await batchProcessor.addJob('survey_insights', {
        surveyId,
        context: {
          surveyTitle: survey.title,
          surveyCategory: survey.category,
          responseCount: survey._count.surveyResponses,
        },
      }, {
        organizationId: req.user!.organizationId,
        userId: req.user!.id,
        surveyId,
        priority: options.priority,
      });

      return res.status(202).json({
        message: 'Survey insights generation job queued',
        jobId,
        estimatedCompletion: new Date(Date.now() + 120000), // 2 minute estimate
        trackingUrl: `/api/ai-analytics/jobs/${jobId}`,
      });
    }

    // Process synchronously
    const result = await aiAnalyticsService.generateSurveyInsights(surveyId, {
      surveyTitle: survey.title,
      surveyCategory: survey.category,
      responseCount: survey._count.surveyResponses,
    });

    const duration = Date.now() - startTime;
    aiMonitoring.recordRequest(
      req.user!.organizationId,
      'survey_insights',
      duration,
      result.tokensUsed || 0,
      true
    );

    res.json({
      ...result,
      metadata: {
        processingTime: duration,
        surveyId,
        responseCount: survey._count.surveyResponses,
      },
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    aiMonitoring.recordRequest(
      req.user!.organizationId,
      'survey_insights',
      duration,
      0,
      false,
      error instanceof Error ? error.message : 'Unknown error'
    );
    throw error;
  }
}));

/**
 * @swagger
 * /api/ai-analytics/engagement-risk:
 *   post:
 *     summary: Predict employee engagement and turnover risk
 *     tags: [AI Analytics]
 *     security:
 *       - bearerAuth: []
 */
router.post('/engagement-risk', requireMinimumRole('HR_ADMIN'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { departmentId, options } = engagementRiskSchema.parse(req.body);
  const startTime = Date.now();

  try {
    await validateAIRequest(req.user!.organizationId, 'engagement_risk');

    if (options.async) {
      const jobId = await batchProcessor.addJob('engagement_risk', {
        organizationId: req.user!.organizationId,
        departmentId,
      }, {
        organizationId: req.user!.organizationId,
        userId: req.user!.id,
        priority: options.priority,
      });

      return res.status(202).json({
        message: 'Engagement risk prediction job queued',
        jobId,
        estimatedCompletion: new Date(Date.now() + 180000), // 3 minute estimate
        trackingUrl: `/api/ai-analytics/jobs/${jobId}`,
      });
    }

    const result = await aiAnalyticsService.predictEngagementRisk(
      req.user!.organizationId,
      departmentId
    );

    const duration = Date.now() - startTime;
    aiMonitoring.recordRequest(
      req.user!.organizationId,
      'engagement_risk',
      duration,
      result.tokensUsed || 0,
      true
    );

    res.json({
      ...result,
      metadata: {
        processingTime: duration,
        departmentId,
      },
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    aiMonitoring.recordRequest(
      req.user!.organizationId,
      'engagement_risk',
      duration,
      0,
      false,
      error instanceof Error ? error.message : 'Unknown error'
    );
    throw error;
  }
}));

/**
 * @swagger
 * /api/ai-analytics/response-quality:
 *   post:
 *     summary: Assess survey response quality and detect fraud
 *     tags: [AI Analytics]
 *     security:
 *       - bearerAuth: []
 */
router.post('/response-quality', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { surveyId, options } = responseQualitySchema.parse(req.body);
  const startTime = Date.now();

  try {
    const survey = await prisma.survey.findFirst({
      where: {
        id: surveyId,
        organizationId: req.user!.organizationId,
      },
    });

    if (!survey) {
      throw new NotFoundError('Survey not found');
    }

    await validateAIRequest(req.user!.organizationId, 'response_quality');

    if (options.async) {
      const jobId = await batchProcessor.addJob('response_quality', {
        surveyId,
      }, {
        organizationId: req.user!.organizationId,
        userId: req.user!.id,
        surveyId,
        priority: options.priority,
      });

      return res.status(202).json({
        message: 'Response quality assessment job queued',
        jobId,
        estimatedCompletion: new Date(Date.now() + 90000), // 90 second estimate
        trackingUrl: `/api/ai-analytics/jobs/${jobId}`,
      });
    }

    const result = await aiAnalyticsService.assessResponseQuality(surveyId);

    const duration = Date.now() - startTime;
    aiMonitoring.recordRequest(
      req.user!.organizationId,
      'response_quality',
      duration,
      result.tokensUsed || 0,
      true
    );

    res.json({
      ...result,
      metadata: {
        processingTime: duration,
        surveyId,
      },
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    aiMonitoring.recordRequest(
      req.user!.organizationId,
      'response_quality',
      duration,
      0,
      false,
      error instanceof Error ? error.message : 'Unknown error'
    );
    throw error;
  }
}));

/**
 * @swagger
 * /api/ai-analytics/manager-recommendations:
 *   post:
 *     summary: Generate personalized recommendations for managers
 *     tags: [AI Analytics]
 *     security:
 *       - bearerAuth: []
 */
router.post('/manager-recommendations', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { managerId = req.user!.id, options } = managerRecommendationsSchema.parse(req.body);
  const startTime = Date.now();

  try {
    // Verify manager access
    if (managerId !== req.user!.id && req.user!.role !== 'HR_ADMIN' && req.user!.role !== 'ORG_ADMIN') {
      throw new ValidationError('Can only generate recommendations for yourself unless you are an admin');
    }

    const manager = await prisma.user.findFirst({
      where: {
        id: managerId,
        organizationId: req.user!.organizationId,
        role: { in: ['MANAGER', 'HR_ADMIN', 'ORG_ADMIN'] },
      },
    });

    if (!manager) {
      throw new NotFoundError('Manager not found');
    }

    await validateAIRequest(req.user!.organizationId, 'manager_recommendations');

    if (options.async) {
      const jobId = await batchProcessor.addJob('manager_recommendations', {
        managerId,
      }, {
        organizationId: req.user!.organizationId,
        userId: req.user!.id,
        priority: options.priority,
      });

      return res.status(202).json({
        message: 'Manager recommendations job queued',
        jobId,
        estimatedCompletion: new Date(Date.now() + 120000), // 2 minute estimate
        trackingUrl: `/api/ai-analytics/jobs/${jobId}`,
      });
    }

    const result = await aiAnalyticsService.generateManagerRecommendations(managerId);

    const duration = Date.now() - startTime;
    aiMonitoring.recordRequest(
      req.user!.organizationId,
      'manager_recommendations',
      duration,
      result.tokensUsed || 0,
      true
    );

    res.json({
      ...result,
      metadata: {
        processingTime: duration,
        managerId,
      },
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    aiMonitoring.recordRequest(
      req.user!.organizationId,
      'manager_recommendations',
      duration,
      0,
      false,
      error instanceof Error ? error.message : 'Unknown error'
    );
    throw error;
  }
}));

// Job status and management endpoints

/**
 * @swagger
 * /api/ai-analytics/jobs/{jobId}:
 *   get:
 *     summary: Get AI job status and results
 *     tags: [AI Analytics]
 *     security:
 *       - bearerAuth: []
 */
router.get('/jobs/:jobId', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { jobId } = req.params;

  const job = await batchProcessor.getJob(jobId);
  if (!job) {
    throw new NotFoundError('Job not found');
  }

  // Verify organization access
  if (job.organizationId !== req.user!.organizationId) {
    throw new ValidationError('Access denied to this job');
  }

  res.json({
    job: {
      id: job.id,
      type: job.type,
      status: job.status,
      progress: job.progress,
      createdAt: job.createdAt,
      result: job.result,
      error: job.error,
      estimatedCompletion: job.estimatedDuration
        ? new Date(job.createdAt.getTime() + job.estimatedDuration)
        : null,
    },
  });
}));

/**
 * @swagger
 * /api/ai-analytics/jobs:
 *   get:
 *     summary: Get organization's AI jobs
 *     tags: [AI Analytics]
 *     security:
 *       - bearerAuth: []
 */
router.get('/jobs', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { status, type, limit = '10' } = req.query;

  const jobs = await batchProcessor.getJobsByOrganization(req.user!.organizationId);

  let filteredJobs = jobs;

  if (status) {
    filteredJobs = filteredJobs.filter(job => job.status === status);
  }

  if (type) {
    filteredJobs = filteredJobs.filter(job => job.type === type);
  }

  // Limit results
  const limitNum = Math.min(parseInt(limit as string, 10), 100);
  filteredJobs = filteredJobs.slice(0, limitNum);

  res.json({
    jobs: filteredJobs.map(job => ({
      id: job.id,
      type: job.type,
      status: job.status,
      progress: job.progress,
      createdAt: job.createdAt,
      estimatedCompletion: job.estimatedDuration
        ? new Date(job.createdAt.getTime() + job.estimatedDuration)
        : null,
    })),
    total: jobs.length,
    filtered: filteredJobs.length,
  });
}));

/**
 * @swagger
 * /api/ai-analytics/jobs/{jobId}/cancel:
 *   post:
 *     summary: Cancel a pending AI job
 *     tags: [AI Analytics]
 *     security:
 *       - bearerAuth: []
 */
router.post('/jobs/:jobId/cancel', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { jobId } = req.params;

  const job = await batchProcessor.getJob(jobId);
  if (!job) {
    throw new NotFoundError('Job not found');
  }

  if (job.organizationId !== req.user!.organizationId) {
    throw new ValidationError('Access denied to this job');
  }

  const cancelled = await batchProcessor.cancelJob(jobId);

  if (cancelled) {
    logger.info('AI job cancelled', {
      jobId,
      type: job.type,
      userId: req.user!.id,
      organizationId: req.user!.organizationId,
    });

    res.json({ message: 'Job cancelled successfully' });
  } else {
    res.json({ message: 'Job could not be cancelled (may already be processing)' });
  }
}));

// Monitoring and metrics endpoints

/**
 * @swagger
 * /api/ai-analytics/metrics:
 *   get:
 *     summary: Get AI usage metrics
 *     tags: [AI Analytics]
 *     security:
 *       - bearerAuth: []
 */
router.get('/metrics', requireMinimumRole('HR_ADMIN'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { timeframe = 'day' } = req.query;

  const performanceMetrics = aiMonitoring.getPerformanceMetrics();
  const usageMetrics = aiMonitoring.getOrganizationUsage(
    req.user!.organizationId,
    timeframe as 'hour' | 'day' | 'week' | 'month'
  );
  const alerts = aiMonitoring.getActiveAlerts(req.user!.organizationId);

  res.json({
    performance: performanceMetrics,
    usage: usageMetrics,
    alerts,
    summary: {
      totalRequests: (usageMetrics?.sentimentAnalysisRequests || 0) +
                    (usageMetrics?.insightGenerationRequests || 0) +
                    (usageMetrics?.riskPredictionRequests || 0) +
                    (usageMetrics?.responseQualityChecks || 0) +
                    (usageMetrics?.managerRecommendations || 0),
      totalCost: usageMetrics?.totalCost || 0,
      averageJobDuration: usageMetrics?.averageJobDuration || 0,
      alertCount: alerts.length,
    },
  });
}));

// Helper functions

async function validateAIRequest(organizationId: string, requestType: string): Promise<void> {
  // Check organization-specific rate limits or quotas
  const usage = aiMonitoring.getOrganizationUsage(organizationId, 'day');

  if (usage) {
    const totalRequests = usage.sentimentAnalysisRequests +
                         usage.insightGenerationRequests +
                         usage.riskPredictionRequests +
                         usage.responseQualityChecks +
                         usage.managerRecommendations;

    // Example rate limit: 1000 requests per day
    if (totalRequests >= 1000) {
      throw new ValidationError('Daily AI request limit exceeded. Please try again tomorrow.');
    }

    // Example cost limit: $500 per day
    if (usage.totalCost >= 500) {
      throw new ValidationError('Daily AI cost limit exceeded. Please contact support to increase your limit.');
    }
  }

  // Check for active critical alerts
  const criticalAlerts = aiMonitoring.getActiveAlerts(organizationId)
    .filter(alert => alert.severity === 'critical');

  if (criticalAlerts.length > 0) {
    throw new ValidationError('AI services temporarily limited due to system alerts. Please try again later.');
  }
}

export { router as aiAnalyticsRouter };
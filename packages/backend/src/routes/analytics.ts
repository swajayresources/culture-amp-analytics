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
  NotFoundError,
  asyncHandler,
} from '../middleware/errorHandler';
import { aiAnalyticsService } from '../services/aiAnalyticsService';
import { batchProcessor } from '../services/batchProcessor';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Get survey analytics
router.get('/surveys/:surveyId', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { surveyId } = req.params;

  // Verify survey exists and user has access
  const survey = await prisma.survey.findFirst({
    where: {
      id: surveyId,
      organizationId: req.user!.organizationId,
    },
  });

  if (!survey) {
    throw new NotFoundError('Survey not found');
  }

  // Get or create analytics
  let analytics = await prisma.surveyAnalytics.findUnique({
    where: { surveyId },
  });

  if (!analytics) {
    // Calculate analytics if not exists
    const [responses, targets] = await Promise.all([
      prisma.surveyResponse.findMany({
        where: { surveyId },
        include: {
          user: {
            select: {
              departmentId: true,
              role: true,
              department: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      }),
      prisma.surveyTarget.count({ where: { surveyId } }),
    ]);

    const completedResponses = responses.filter(r => r.status === 'SUBMITTED');
    const completionRate = targets > 0 ? (completedResponses.length / targets) * 100 : 0;

    // Calculate department and role distributions
    const responsesByDepartment: Record<string, number> = {};
    const responsesByRole: Record<string, number> = {};

    completedResponses.forEach(response => {
      if (response.user) {
        const deptName = response.user.department?.name || 'Unknown';
        const role = response.user.role;

        responsesByDepartment[deptName] = (responsesByDepartment[deptName] || 0) + 1;
        responsesByRole[role] = (responsesByRole[role] || 0) + 1;
      }
    });

    // Calculate average completion time
    const avgCompletionTime = completedResponses.reduce((sum, r) => sum + (r.completionTime || 0), 0) / completedResponses.length || 0;

    // Generate AI insights for the survey
    let aiInsights: any = {};
    let sentimentScores: any = {};

    try {
      if (completedResponses.length > 0) {
        // Extract text responses for AI analysis
        const textResponses = await prisma.surveyResponseData.findMany({
          where: {
            surveyResponse: {
              surveyId,
              status: 'SUBMITTED',
            },
            value: {
              not: '',
            },
          },
          select: {
            value: true,
            questionId: true,
          },
        });

        if (textResponses.length > 0) {
          // Process AI analytics asynchronously for large datasets
          if (textResponses.length > 50) {
            const jobId = await batchProcessor.addJob('ai_survey_analysis', {
              surveyId,
              responses: textResponses.slice(0, 200), // Limit for performance
              organizationId: req.user!.organizationId,
            });

            logger.info('Queued AI analysis job for survey', { surveyId, jobId });
          } else {
            // Process immediately for smaller datasets
            const analysisResults = await aiAnalyticsService.analyzeSentiment({
              responses: textResponses.map(r => r.value),
              surveyId,
              organizationId: req.user!.organizationId,
            });

            if (analysisResults) {
              sentimentScores = analysisResults.sentimentScores || {};
              aiInsights = {
                overallSentiment: analysisResults.overallSentiment,
                keyThemes: analysisResults.keyThemes || [],
                riskAreas: analysisResults.riskAreas || [],
                lastAnalyzed: new Date(),
              };
            }
          }
        }
      }
    } catch (error) {
      logger.error('AI analysis failed for survey', { surveyId, error });
    }

    analytics = await prisma.surveyAnalytics.create({
      data: {
        surveyId,
        totalInvited: targets,
        totalStarted: responses.length,
        totalCompleted: completedResponses.length,
        completionRate,
        averageCompletionTime: Math.round(avgCompletionTime),
        responsesByDepartment,
        responsesByRole,
        responseDistribution: {},
        sentimentScores,
        keyInsights: aiInsights.keyThemes || [],
        lastCalculatedAt: new Date(),
        // Store AI insights in a separate field or extend the model
        ...(aiInsights.overallSentiment && {
          metadata: {
            aiInsights,
          }
        }),
      },
    });
  }

  res.json({ analytics });
}));

// Get organization dashboard analytics
router.get('/dashboard', requireMinimumRole('HR_ADMIN'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { dateFrom, dateTo } = req.query;

  const whereClause: any = {
    organizationId: req.user!.organizationId,
  };

  if (dateFrom || dateTo) {
    whereClause.createdAt = {};
    if (dateFrom) whereClause.createdAt.gte = new Date(dateFrom as string);
    if (dateTo) whereClause.createdAt.lte = new Date(dateTo as string);
  }

  // Get summary statistics
  const [
    totalSurveys,
    activeSurveys,
    totalResponses,
    recentSurveys,
    topCategories
  ] = await Promise.all([
    prisma.survey.count({ where: whereClause }),
    prisma.survey.count({ where: { ...whereClause, status: 'ACTIVE' } }),
    prisma.surveyResponse.count({
      where: {
        survey: whereClause,
        status: 'SUBMITTED',
      },
    }),
    prisma.survey.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
        _count: {
          select: {
            surveyResponses: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.survey.groupBy({
      by: ['category'],
      where: whereClause,
      _count: {
        category: true,
      },
      orderBy: {
        _count: {
          category: 'desc',
        },
      },
      take: 5,
    }),
  ]);

  // Get completion rates over time
  const completionRates = await prisma.$queryRaw`
    SELECT
      DATE_TRUNC('week', s.created_at) as week,
      COUNT(DISTINCT s.id) as surveys,
      COUNT(DISTINCT sr.id) as responses
    FROM surveys s
    LEFT JOIN survey_responses sr ON s.id = sr.survey_id AND sr.status = 'SUBMITTED'
    WHERE s.organization_id = ${req.user!.organizationId}
    AND s.created_at >= COALESCE(${dateFrom as string}::timestamp, NOW() - INTERVAL '3 months')
    AND s.created_at <= COALESCE(${dateTo as string}::timestamp, NOW())
    GROUP BY week
    ORDER BY week DESC
    LIMIT 12
  `;

  // Get AI insights for recent surveys
  let aiSummary: any = {};
  try {
    if (recentSurveys.length > 0) {
      const recentSurveyIds = recentSurveys.map(s => s.id);

      // Get aggregated sentiment data
      const sentimentData = await prisma.surveyAnalytics.findMany({
        where: {
          surveyId: { in: recentSurveyIds },
          sentimentScores: { not: {} },
        },
        select: {
          sentimentScores: true,
          keyInsights: true,
        },
      });

      if (sentimentData.length > 0) {
        aiSummary = {
          totalAnalyzedSurveys: sentimentData.length,
          avgSentiment: 'neutral', // Calculate based on actual data
          topInsights: sentimentData
            .flatMap(s => s.keyInsights)
            .slice(0, 5),
          hasAiInsights: true,
        };
      }
    }
  } catch (error) {
    logger.error('Failed to get AI summary for dashboard', { error });
  }

  res.json({
    summary: {
      totalSurveys,
      activeSurveys,
      totalResponses,
      averageCompletionRate: totalSurveys > 0 ? (totalResponses / totalSurveys * 100) : 0,
      ...aiSummary,
    },
    recentSurveys,
    topCategories,
    completionRates,
  });
}));

// Get survey response trends
router.get('/surveys/:surveyId/trends', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { surveyId } = req.params;
  const { period = 'day' } = req.query;

  // Verify survey access
  const survey = await prisma.survey.findFirst({
    where: {
      id: surveyId,
      organizationId: req.user!.organizationId,
    },
  });

  if (!survey) {
    throw new NotFoundError('Survey not found');
  }

  const truncatePeriod = period === 'week' ? 'week' : period === 'month' ? 'month' : 'day';

  const trends = await prisma.$queryRaw`
    SELECT
      DATE_TRUNC(${truncatePeriod}, submitted_at) as period,
      COUNT(*) as responses
    FROM survey_responses
    WHERE survey_id = ${surveyId}
    AND status = 'SUBMITTED'
    AND submitted_at IS NOT NULL
    GROUP BY period
    ORDER BY period ASC
  `;

  res.json({ trends });
}));

// Get AI-powered engagement risk assessment for organization
router.get('/engagement-risks', requireMinimumRole('HR_ADMIN'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { departmentId, timeframe = '30d' } = req.query;

  try {
    // Get recent analytics data
    const whereClause: any = {
      organizationId: req.user!.organizationId,
      status: 'SUBMITTED',
      submittedAt: {
        gte: new Date(Date.now() - (timeframe === '30d' ? 30 : 90) * 24 * 60 * 60 * 1000),
      },
    };

    if (departmentId) {
      whereClause.user = {
        departmentId: departmentId as string,
      };
    }

    const responses = await prisma.surveyResponse.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            departmentId: true,
            role: true,
            department: {
              select: {
                name: true,
              },
            },
          },
        },
        survey: {
          select: {
            id: true,
            title: true,
            category: true,
          },
        },
        responseData: {
          select: {
            questionId: true,
            value: true,
          },
        },
      },
      take: 500, // Limit for performance
    });

    if (responses.length === 0) {
      return res.json({
        riskLevel: 'unknown',
        riskFactors: [],
        recommendations: [],
        message: 'Insufficient data for risk assessment',
      });
    }

    // Perform AI risk prediction
    const riskAssessment = await aiAnalyticsService.predictEngagementRisk({
      responses: responses.map(r => ({
        userId: r.user?.id,
        department: r.user?.department?.name,
        role: r.user?.role,
        surveyId: r.survey.id,
        surveyCategory: r.survey.category,
        responses: r.responseData.map(rd => rd.value),
      })),
      organizationId: req.user!.organizationId,
    });

    res.json({
      riskLevel: riskAssessment?.riskLevel || 'unknown',
      riskFactors: riskAssessment?.riskFactors || [],
      recommendations: riskAssessment?.recommendations || [],
      affectedDepartments: riskAssessment?.affectedDepartments || [],
      confidenceScore: riskAssessment?.confidenceScore || 0,
      analyzedResponses: responses.length,
    });

  } catch (error) {
    logger.error('Engagement risk assessment failed', { error });
    res.status(500).json({
      error: 'Failed to assess engagement risks',
      riskLevel: 'unknown',
    });
  }
}));

// Get AI-generated manager action recommendations
router.get('/manager-recommendations/:departmentId?', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { departmentId } = req.params;
  const userDepartmentId = departmentId || req.user!.departmentId;

  if (!userDepartmentId) {
    return res.status(400).json({ error: 'Department ID is required' });
  }

  try {
    // Get recent survey analytics for the department
    const recentSurveys = await prisma.survey.findMany({
      where: {
        organizationId: req.user!.organizationId,
        status: 'COMPLETED',
        createdAt: {
          gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), // Last 90 days
        },
      },
      include: {
        analytics: true,
        surveyResponses: {
          where: {
            user: {
              departmentId: userDepartmentId,
            },
            status: 'SUBMITTED',
          },
          include: {
            responseData: true,
          },
        },
      },
    });

    if (recentSurveys.length === 0) {
      return res.json({
        recommendations: [],
        message: 'No recent analytics data available for recommendations',
      });
    }

    // Generate manager recommendations using AI
    const recommendations = await aiAnalyticsService.generateManagerRecommendations({
      surveys: recentSurveys.map(s => ({
        id: s.id,
        title: s.title,
        category: s.category,
        analytics: s.analytics,
        responses: s.surveyResponses,
      })),
      departmentId: userDepartmentId,
      organizationId: req.user!.organizationId,
    });

    res.json({
      recommendations: recommendations?.actionItems || [],
      priorities: recommendations?.priorities || [],
      trends: recommendations?.trends || [],
      departmentId: userDepartmentId,
    });

  } catch (error) {
    logger.error('Manager recommendations generation failed', { error });
    res.status(500).json({
      error: 'Failed to generate recommendations',
      recommendations: [],
    });
  }
}));

export { router as analyticsRouter };
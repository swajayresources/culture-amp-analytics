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
  ValidationError,
  asyncHandler,
} from '../middleware/errorHandler';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Validation schemas
const generateInsightSchema = z.object({
  surveyId: z.string().uuid(),
  insightType: z.enum(['ENGAGEMENT_TREND', 'SENTIMENT_ANALYSIS', 'RESPONSE_PATTERN', 'DEMOGRAPHIC_INSIGHT', 'ANOMALY_DETECTION', 'CORRELATION_ANALYSIS', 'PREDICTIVE_INSIGHT']).optional(),
});

// Get AI insights for survey
router.get('/surveys/:surveyId', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { surveyId } = req.params;
  const { insightType, reviewed } = req.query;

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

  const where: any = { surveyId };

  if (insightType) {
    where.insightType = insightType;
  }

  if (reviewed !== undefined) {
    where.isReviewed = reviewed === 'true';
  }

  const insights = await prisma.aIInsight.findMany({
    where,
    select: {
      id: true,
      insightType: true,
      title: true,
      description: true,
      confidence: true,
      priority: true,
      actionable: true,
      recommendedActions: true,
      isReviewed: true,
      createdAt: true,
    },
    orderBy: [
      { priority: 'desc' },
      { confidence: 'desc' },
      { createdAt: 'desc' },
    ],
  });

  res.json({ insights });
}));

// Get specific AI insight
router.get('/:id', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;

  const insight = await prisma.aIInsight.findFirst({
    where: {
      id,
      survey: {
        organizationId: req.user!.organizationId,
      },
    },
    include: {
      survey: {
        select: {
          id: true,
          title: true,
          category: true,
        },
      },
    },
  });

  if (!insight) {
    throw new NotFoundError('AI insight not found');
  }

  res.json({ insight });
}));

// Generate new AI insights for survey
router.post('/generate', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { surveyId, insightType } = generateInsightSchema.parse(req.body);

  // Verify survey access
  const survey = await prisma.survey.findFirst({
    where: {
      id: surveyId,
      organizationId: req.user!.organizationId,
    },
    include: {
      surveyResponses: {
        where: { status: 'SUBMITTED' },
        include: {
          user: {
            select: {
              role: true,
              departmentId: true,
              department: {
                select: {
                  name: true,
                  path: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!survey) {
    throw new NotFoundError('Survey not found');
  }

  if (survey.surveyResponses.length < 3) {
    throw new ValidationError('Survey needs at least 3 responses to generate meaningful insights');
  }

  // Generate insights based on response data
  const insights = await generateSurveyInsights(survey, insightType);

  // Save insights to database
  const savedInsights = await Promise.all(
    insights.map(insight =>
      prisma.aIInsight.create({
        data: {
          surveyId,
          insightType: insight.type,
          title: insight.title,
          description: insight.description,
          data: insight.data,
          confidence: insight.confidence,
          priority: insight.priority,
          actionable: insight.actionable,
          recommendedActions: insight.recommendedActions,
        },
      })
    )
  );

  logger.info('AI insights generated', {
    surveyId,
    insightCount: savedInsights.length,
    generatedBy: req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.status(201).json({
    message: 'AI insights generated successfully',
    insights: savedInsights,
  });
}));

// Mark insight as reviewed
router.patch('/:id/review', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { reviewed = true } = req.body;

  const insight = await prisma.aIInsight.findFirst({
    where: {
      id,
      survey: {
        organizationId: req.user!.organizationId,
      },
    },
  });

  if (!insight) {
    throw new NotFoundError('AI insight not found');
  }

  const updatedInsight = await prisma.aIInsight.update({
    where: { id },
    data: {
      isReviewed: reviewed,
      reviewedAt: reviewed ? new Date() : null,
      reviewedById: reviewed ? req.user!.id : null,
    },
  });

  res.json({
    message: `Insight ${reviewed ? 'marked as reviewed' : 'unmarked as reviewed'}`,
    insight: updatedInsight,
  });
}));

// Delete AI insight
router.delete('/:id', requireMinimumRole('HR_ADMIN'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;

  const insight = await prisma.aIInsight.findFirst({
    where: {
      id,
      survey: {
        organizationId: req.user!.organizationId,
      },
    },
  });

  if (!insight) {
    throw new NotFoundError('AI insight not found');
  }

  await prisma.aIInsight.delete({
    where: { id },
  });

  logger.info('AI insight deleted', {
    insightId: id,
    deletedBy: req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.json({
    message: 'AI insight deleted successfully',
  });
}));

// Helper function to generate insights from analytics data
async function generateSurveyInsights(survey: any, insightType?: string): Promise<any[]> {
  const insights = [];
  const responses = survey.surveyResponses;

  // Department distribution analysis
  if (!insightType || insightType === 'DEMOGRAPHIC_INSIGHT') {
    const departmentCounts: Record<string, number> = {};
    responses.forEach((response: any) => {
      if (response.user?.department?.name) {
        const deptName = response.user.department.name;
        departmentCounts[deptName] = (departmentCounts[deptName] || 0) + 1;
      }
    });

    const totalResponses = responses.length;
    const departments = Object.entries(departmentCounts);

    if (departments.length > 1) {
      const dominantDept = departments.reduce((max, curr) => curr[1] > max[1] ? curr : max);
      const dominantPercentage = (dominantDept[1] / totalResponses) * 100;

      if (dominantPercentage > 60) {
        insights.push({
          type: 'DEMOGRAPHIC_INSIGHT',
          title: `High Response Rate from ${dominantDept[0]}`,
          description: `${dominantPercentage.toFixed(1)}% of responses came from ${dominantDept[0]} department. Consider encouraging participation from other departments for more balanced insights.`,
          data: { departmentDistribution: departmentCounts },
          confidence: 0.9,
          priority: 'MEDIUM',
          actionable: true,
          recommendedActions: [
            {
              action: 'Send targeted reminders to underrepresented departments',
              effort: 'low',
              impact: 'medium',
            },
          ],
        });
      }
    }
  }

  // Response pattern analysis
  if (!insightType || insightType === 'RESPONSE_PATTERN') {
    // Analyze response data for patterns
    const responseValues = responses.map((r: any) => r.responseData);

    if (responseValues.length >= 5) {
      // Simple sentiment analysis based on numeric responses
      let positiveCount = 0;
      let negativeCount = 0;
      let totalRatings = 0;

      responseValues.forEach((data: any) => {
        Object.values(data).forEach((value: any) => {
          if (typeof value === 'number' && value >= 1 && value <= 5) {
            totalRatings++;
            if (value >= 4) positiveCount++;
            else if (value <= 2) negativeCount++;
          }
        });
      });

      if (totalRatings > 0) {
        const positiveRatio = positiveCount / totalRatings;
        const negativeRatio = negativeCount / totalRatings;

        if (positiveRatio > 0.7) {
          insights.push({
            type: 'RESPONSE_PATTERN',
            title: 'Overall Positive Sentiment Detected',
            description: `${(positiveRatio * 100).toFixed(1)}% of numeric responses are positive (4-5 out of 5). This indicates strong satisfaction levels.`,
            data: {
              positiveRatio,
              negativeRatio,
              totalRatings,
            },
            confidence: 0.85,
            priority: 'HIGH',
            actionable: false,
            recommendedActions: [
              {
                action: 'Share positive results with the team to boost morale',
                effort: 'low',
                impact: 'high',
              },
            ],
          });
        } else if (negativeRatio > 0.4) {
          insights.push({
            type: 'RESPONSE_PATTERN',
            title: 'Areas for Improvement Identified',
            description: `${(negativeRatio * 100).toFixed(1)}% of numeric responses indicate dissatisfaction (1-2 out of 5). This requires attention.`,
            data: {
              positiveRatio,
              negativeRatio,
              totalRatings,
            },
            confidence: 0.8,
            priority: 'HIGH',
            actionable: true,
            recommendedActions: [
              {
                action: 'Conduct follow-up interviews with dissatisfied respondents',
                effort: 'medium',
                impact: 'high',
              },
              {
                action: 'Create action plan to address identified issues',
                effort: 'high',
                impact: 'high',
              },
            ],
          });
        }
      }
    }
  }

  // Engagement trend analysis (for multiple surveys)
  if (!insightType || insightType === 'ENGAGEMENT_TREND') {
    if (survey.category === 'ENGAGEMENT') {
      const previousSurveys = await prisma.survey.findMany({
        where: {
          organizationId: survey.organizationId,
          category: 'ENGAGEMENT',
          status: 'CLOSED',
          id: { not: survey.id },
        },
        include: {
          surveyAnalytics: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 3,
      });

      if (previousSurveys.length > 0) {
        const currentResponseCount = responses.length;
        const avgPreviousResponses = previousSurveys.reduce((sum, s) => sum + (s.surveyAnalytics?.totalCompleted || 0), 0) / previousSurveys.length;

        if (currentResponseCount > avgPreviousResponses * 1.2) {
          insights.push({
            type: 'ENGAGEMENT_TREND',
            title: 'Increased Survey Participation',
            description: `This survey has ${currentResponseCount} responses, which is ${((currentResponseCount / avgPreviousResponses - 1) * 100).toFixed(1)}% higher than recent surveys. This suggests improved engagement.`,
            data: {
              currentResponses: currentResponseCount,
              averagePreviousResponses: avgPreviousResponses,
              improvementPercent: ((currentResponseCount / avgPreviousResponses - 1) * 100),
            },
            confidence: 0.75,
            priority: 'MEDIUM',
            actionable: false,
            recommendedActions: [],
          });
        }
      }
    }
  }

  return insights;
}

export { router as aiInsightsRouter };
import cron from 'node-cron';
import { prisma } from './database';
import { logger } from '../utils/logger';
import { config } from './environment';

export function setupScheduledJobs(): void {
  if (config.NODE_ENV === 'production') {
    // Clean up expired sessions daily at 2 AM
    cron.schedule('0 2 * * *', async () => {
      try {
        logger.info('Running scheduled job: Clean up expired sessions');

        const result = await prisma.userSession.deleteMany({
          where: {
            expiresAt: {
              lt: new Date(),
            },
          },
        });

        logger.info(`Cleaned up ${result.count} expired sessions`);
      } catch (error) {
        logger.error('Failed to clean up expired sessions:', error);
      }
    });

    // Update survey analytics daily at 3 AM
    cron.schedule('0 3 * * *', async () => {
      try {
        logger.info('Running scheduled job: Update survey analytics');

        const activeSurveys = await prisma.survey.findMany({
          where: {
            status: 'ACTIVE',
          },
          select: { id: true },
        });

        for (const survey of activeSurveys) {
          await updateSurveyAnalytics(survey.id);
        }

        logger.info(`Updated analytics for ${activeSurveys.length} active surveys`);
      } catch (error) {
        logger.error('Failed to update survey analytics:', error);
      }
    });

    // Send survey reminders every hour during business hours
    cron.schedule('0 9-17 * * 1-5', async () => {
      try {
        logger.info('Running scheduled job: Send survey reminders');
        await sendSurveyReminders();
      } catch (error) {
        logger.error('Failed to send survey reminders:', error);
      }
    });

    logger.info('Scheduled jobs initialized for production environment');
  } else {
    logger.info('Scheduled jobs disabled in development environment');
  }
}

async function updateSurveyAnalytics(surveyId: string): Promise<void> {
  try {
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

    // Upsert analytics
    await prisma.surveyAnalytics.upsert({
      where: { surveyId },
      update: {
        totalStarted: responses.length,
        totalCompleted: completedResponses.length,
        completionRate,
        averageCompletionTime: Math.round(avgCompletionTime),
        responsesByDepartment,
        responsesByRole,
        lastCalculatedAt: new Date(),
      },
      create: {
        surveyId,
        totalInvited: targets,
        totalStarted: responses.length,
        totalCompleted: completedResponses.length,
        completionRate,
        averageCompletionTime: Math.round(avgCompletionTime),
        responsesByDepartment,
        responsesByRole,
        responseDistribution: {},
        sentimentScores: {},
        keyInsights: [],
        lastCalculatedAt: new Date(),
      },
    });

    logger.debug(`Updated analytics for survey ${surveyId}`);
  } catch (error) {
    logger.error(`Failed to update analytics for survey ${surveyId}:`, error);
  }
}

async function sendSurveyReminders(): Promise<void> {
  try {
    const reminderDate = new Date();
    reminderDate.setHours(reminderDate.getHours() - 24); // 24 hours ago

    const surveysNeedingReminders = await prisma.survey.findMany({
      where: {
        status: 'ACTIVE',
        settings: {
          path: ['sendReminders'],
          equals: true,
        },
      },
      include: {
        surveyTargets: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        surveyResponses: {
          where: {
            status: 'SUBMITTED',
          },
          select: {
            userId: true,
          },
        },
      },
    });

    for (const survey of surveysNeedingReminders) {
      const respondedUserIds = new Set(survey.surveyResponses.map(r => r.userId).filter(Boolean));

      const pendingTargets = survey.surveyTargets.filter(target =>
        target.userId && !respondedUserIds.has(target.userId)
      );

      if (pendingTargets.length > 0) {
        // In a real application, you would integrate with an email service here
        logger.info(`Would send reminders to ${pendingTargets.length} users for survey "${survey.title}"`);

        // Create reminder records
        const reminderData = pendingTargets.map(target => ({
          surveyId: survey.id,
          userId: target.userId!,
          type: 'EMAIL' as const,
          scheduledAt: new Date(),
        }));

        await prisma.surveyReminder.createMany({
          data: reminderData,
          skipDuplicates: true,
        });
      }
    }
  } catch (error) {
    logger.error('Failed to process survey reminders:', error);
  }
}
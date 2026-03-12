import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { logger } from '../utils/logger';
import {
  authenticate,
  requireRole,
  requireMinimumRole,
  AuthenticatedRequest,
} from '../middleware/auth';
import {
  ValidationError,
  NotFoundError,
  AuthorizationError,
  asyncHandler,
} from '../middleware/errorHandler';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Validation schemas
const createSurveySchema = z.object({
  templateId: z.string().uuid().optional(),
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().optional(),
  category: z.enum(['ENGAGEMENT', 'CULTURE', 'ONBOARDING', 'EXIT', 'PERFORMANCE', 'WELLBEING', 'DIVERSITY_INCLUSION', 'FEEDBACK_360', 'PULSE', 'CUSTOM']),
  questionSchema: z.object({
    title: z.string(),
    description: z.string().optional(),
    pages: z.array(z.object({
      name: z.string(),
      elements: z.array(z.any()),
    })),
  }),
  settings: z.object({
    isAnonymous: z.boolean().default(false),
    allowMultiple: z.boolean().default(false),
    sendReminders: z.boolean().default(true),
    reminderDays: z.array(z.number()).default([3, 7, 14]),
  }).default({}),
  launchDate: z.string().datetime().optional(),
  closeDate: z.string().datetime().optional(),
  targetDepartments: z.array(z.string().uuid()).optional(),
  targetUsers: z.array(z.string().uuid()).optional(),
});

const updateSurveySchema = createSurveySchema.partial();

const surveyResponseSchema = z.object({
  responseData: z.record(z.any()),
  metadata: z.object({
    browser: z.string().optional(),
    os: z.string().optional(),
    device: z.string().optional(),
    referrer: z.string().optional(),
  }).default({}),
});

// Get all surveys (with filtering and pagination)
router.get('/', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const {
    page = '1',
    limit = '10',
    status,
    category,
    search,
    createdBy,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = req.query;

  const pageNum = parseInt(page as string, 10);
  const limitNum = Math.min(parseInt(limit as string, 10), 100); // Max 100 items per page
  const offset = (pageNum - 1) * limitNum;

  // Build where clause
  const where: any = {
    organizationId: req.user!.organizationId,
  };

  if (status) {
    where.status = status;
  }

  if (category) {
    where.category = category;
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (createdBy) {
    where.createdById = createdBy;
  }

  // Check user permissions for filtering
  if (req.user!.role === 'EMPLOYEE') {
    // Employees can only see surveys they're targeted for
    where.OR = [
      {
        surveyTargets: {
          some: {
            userId: req.user!.id,
          },
        },
      },
      {
        surveyTargets: {
          some: {
            departmentId: req.user!.departmentId,
          },
        },
      },
    ];
  } else if (req.user!.role === 'MANAGER' && req.user!.departmentId) {
    // Managers can see surveys for their department
    where.OR = [
      { createdById: req.user!.id },
      {
        surveyTargets: {
          some: {
            departmentId: req.user!.departmentId,
          },
        },
      },
    ];
  }

  // Get surveys with counts
  const [surveys, total] = await Promise.all([
    prisma.survey.findMany({
      where,
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        status: true,
        launchDate: true,
        closeDate: true,
        isAnonymous: true,
        allowMultiple: true,
        createdAt: true,
        updatedAt: true,
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        template: {
          select: {
            id: true,
            name: true,
            category: true,
          },
        },
        _count: {
          select: {
            surveyTargets: true,
            surveyResponses: true,
          },
        },
      },
      orderBy: {
        [sortBy as string]: sortOrder,
      },
      skip: offset,
      take: limitNum,
    }),
    prisma.survey.count({ where }),
  ]);

  const hasNext = offset + limitNum < total;
  const hasPrev = pageNum > 1;

  res.json({
    surveys,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
      hasNext,
      hasPrev,
    },
  });
}));

// Get survey by ID
router.get('/:id', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;

  const survey = await prisma.survey.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
    },
    include: {
      template: {
        select: {
          id: true,
          name: true,
          category: true,
        },
      },
      createdBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      surveyTargets: {
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          department: {
            select: {
              id: true,
              name: true,
              path: true,
            },
          },
        },
      },
      _count: {
        select: {
          surveyResponses: true,
        },
      },
    },
  });

  if (!survey) {
    throw new NotFoundError('Survey not found');
  }

  // Check if user has access to this survey
  const hasAccess = req.user!.role === 'ORG_ADMIN' ||
                   req.user!.role === 'HR_ADMIN' ||
                   survey.createdById === req.user!.id ||
                   survey.surveyTargets.some(target =>
                     target.userId === req.user!.id ||
                     target.departmentId === req.user!.departmentId
                   );

  if (!hasAccess) {
    throw new AuthorizationError('Access denied to this survey');
  }

  res.json({ survey });
}));

// Create new survey
router.post('/', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const validatedData = createSurveySchema.parse(req.body);

  // Validate template if provided
  if (validatedData.templateId) {
    const template = await prisma.surveyTemplate.findFirst({
      where: {
        id: validatedData.templateId,
        OR: [
          { organizationId: req.user!.organizationId },
          { isPublic: true },
        ],
      },
    });

    if (!template) {
      throw new NotFoundError('Survey template not found');
    }
  }

  // Validate dates
  if (validatedData.launchDate && validatedData.closeDate) {
    const launch = new Date(validatedData.launchDate);
    const close = new Date(validatedData.closeDate);

    if (close <= launch) {
      throw new ValidationError('Close date must be after launch date');
    }
  }

  // Create survey in transaction
  const survey = await prisma.$transaction(async (tx) => {
    const newSurvey = await tx.survey.create({
      data: {
        organizationId: req.user!.organizationId,
        templateId: validatedData.templateId,
        createdById: req.user!.id,
        title: validatedData.title,
        description: validatedData.description,
        category: validatedData.category,
        questionSchema: validatedData.questionSchema,
        settings: validatedData.settings,
        launchDate: validatedData.launchDate ? new Date(validatedData.launchDate) : undefined,
        closeDate: validatedData.closeDate ? new Date(validatedData.closeDate) : undefined,
        isAnonymous: validatedData.settings.isAnonymous,
        allowMultiple: validatedData.settings.allowMultiple,
      },
      include: {
        template: true,
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    // Create survey targets
    const targets = [];

    if (validatedData.targetUsers?.length) {
      for (const userId of validatedData.targetUsers) {
        targets.push({
          surveyId: newSurvey.id,
          userId,
        });
      }
    }

    if (validatedData.targetDepartments?.length) {
      for (const departmentId of validatedData.targetDepartments) {
        targets.push({
          surveyId: newSurvey.id,
          departmentId,
        });
      }
    }

    if (targets.length > 0) {
      await tx.surveyTarget.createMany({
        data: targets,
      });
    }

    return newSurvey;
  });

  logger.info('Survey created', {
    surveyId: survey.id,
    title: survey.title,
    createdBy: req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.status(201).json({
    message: 'Survey created successfully',
    survey,
  });
}));

// Update survey
router.put('/:id', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const validatedData = updateSurveySchema.parse(req.body);

  // Check if survey exists and user has permission
  const existingSurvey = await prisma.survey.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
    },
  });

  if (!existingSurvey) {
    throw new NotFoundError('Survey not found');
  }

  // Only survey creator or admins can update
  if (existingSurvey.createdById !== req.user!.id &&
      !['ORG_ADMIN', 'HR_ADMIN'].includes(req.user!.role)) {
    throw new AuthorizationError('Only survey creators or admins can update surveys');
  }

  // Can't update if survey is already closed
  if (existingSurvey.status === 'CLOSED') {
    throw new ValidationError('Cannot update closed survey');
  }

  // Validate dates if provided
  if (validatedData.launchDate && validatedData.closeDate) {
    const launch = new Date(validatedData.launchDate);
    const close = new Date(validatedData.closeDate);

    if (close <= launch) {
      throw new ValidationError('Close date must be after launch date');
    }
  }

  // Update survey
  const updatedSurvey = await prisma.survey.update({
    where: { id },
    data: {
      ...validatedData,
      launchDate: validatedData.launchDate ? new Date(validatedData.launchDate) : undefined,
      closeDate: validatedData.closeDate ? new Date(validatedData.closeDate) : undefined,
      isAnonymous: validatedData.settings?.isAnonymous,
      allowMultiple: validatedData.settings?.allowMultiple,
      updatedAt: new Date(),
    },
    include: {
      template: true,
      createdBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
  });

  logger.info('Survey updated', {
    surveyId: id,
    updatedBy: req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.json({
    message: 'Survey updated successfully',
    survey: updatedSurvey,
  });
}));

// Delete survey
router.delete('/:id', requireMinimumRole('HR_ADMIN'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;

  const survey = await prisma.survey.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
    },
  });

  if (!survey) {
    throw new NotFoundError('Survey not found');
  }

  // Can't delete if survey has responses
  const responseCount = await prisma.surveyResponse.count({
    where: { surveyId: id },
  });

  if (responseCount > 0) {
    throw new ValidationError('Cannot delete survey with responses. Archive it instead.');
  }

  // Delete survey and related data
  await prisma.$transaction(async (tx) => {
    await tx.surveyTarget.deleteMany({
      where: { surveyId: id },
    });

    await tx.survey.delete({
      where: { id },
    });
  });

  logger.info('Survey deleted', {
    surveyId: id,
    deletedBy: req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.json({
    message: 'Survey deleted successfully',
  });
}));

// Launch survey
router.post('/:id/launch', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;

  const survey = await prisma.survey.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
    },
  });

  if (!survey) {
    throw new NotFoundError('Survey not found');
  }

  if (survey.status !== 'DRAFT' && survey.status !== 'SCHEDULED') {
    throw new ValidationError('Only draft or scheduled surveys can be launched');
  }

  // Launch survey
  const updatedSurvey = await prisma.survey.update({
    where: { id },
    data: {
      status: 'ACTIVE',
      launchDate: new Date(),
      publishedAt: new Date(),
    },
  });

  logger.info('Survey launched', {
    surveyId: id,
    launchedBy: req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.json({
    message: 'Survey launched successfully',
    survey: updatedSurvey,
  });
}));

// Close survey
router.post('/:id/close', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;

  const survey = await prisma.survey.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
    },
  });

  if (!survey) {
    throw new NotFoundError('Survey not found');
  }

  if (survey.status !== 'ACTIVE') {
    throw new ValidationError('Only active surveys can be closed');
  }

  // Close survey
  const updatedSurvey = await prisma.survey.update({
    where: { id },
    data: {
      status: 'CLOSED',
      closeDate: new Date(),
    },
  });

  logger.info('Survey closed', {
    surveyId: id,
    closedBy: req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.json({
    message: 'Survey closed successfully',
    survey: updatedSurvey,
  });
}));

// Submit survey response
router.post('/:id/responses', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { responseData, metadata } = surveyResponseSchema.parse(req.body);

  const survey = await prisma.survey.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
      status: 'ACTIVE',
    },
  });

  if (!survey) {
    throw new NotFoundError('Survey not found or not active');
  }

  // Check if user is targeted for this survey
  const isTargeted = await prisma.surveyTarget.findFirst({
    where: {
      surveyId: id,
      OR: [
        { userId: req.user!.id },
        { departmentId: req.user!.departmentId },
      ],
    },
  });

  if (!isTargeted) {
    throw new AuthorizationError('You are not targeted for this survey');
  }

  // Check if user already responded (for non-multiple surveys)
  if (!survey.allowMultiple) {
    const existingResponse = await prisma.surveyResponse.findFirst({
      where: {
        surveyId: id,
        userId: req.user!.id,
        status: 'SUBMITTED',
      },
    });

    if (existingResponse) {
      throw new ValidationError('You have already responded to this survey');
    }
  }

  // Create response
  const response = await prisma.surveyResponse.create({
    data: {
      surveyId: id,
      userId: survey.isAnonymous ? null : req.user!.id,
      sessionId: `session_${req.user!.id}_${Date.now()}`,
      responseData,
      metadata,
      status: 'SUBMITTED',
      startedAt: new Date(),
      completedAt: new Date(),
      submittedAt: new Date(),
      completionTime: 0, // Will be calculated on frontend
      ipAddress: req.ip,
      userAgent: req.get('User-Agent') || 'Unknown',
      isPartial: false,
    },
  });

  logger.info('Survey response submitted', {
    surveyId: id,
    responseId: response.id,
    userId: survey.isAnonymous ? 'anonymous' : req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.status(201).json({
    message: 'Response submitted successfully',
    response: {
      id: response.id,
      submittedAt: response.submittedAt,
    },
  });
}));

// Get survey responses (for survey creators and admins)
router.get('/:id/responses', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const {
    page = '1',
    limit = '10',
    status = 'SUBMITTED',
    department,
    dateFrom,
    dateTo
  } = req.query;

  const pageNum = parseInt(page as string, 10);
  const limitNum = Math.min(parseInt(limit as string, 10), 100);
  const offset = (pageNum - 1) * limitNum;

  // Verify survey access
  const survey = await prisma.survey.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
    },
  });

  if (!survey) {
    throw new NotFoundError('Survey not found');
  }

  // Build where clause
  const where: any = {
    surveyId: id,
    status,
  };

  if (dateFrom) {
    where.submittedAt = {
      ...where.submittedAt,
      gte: new Date(dateFrom as string),
    };
  }

  if (dateTo) {
    where.submittedAt = {
      ...where.submittedAt,
      lte: new Date(dateTo as string),
    };
  }

  if (department) {
    where.user = {
      departmentId: department,
    };
  }

  // Get responses
  const [responses, total] = await Promise.all([
    prisma.surveyResponse.findMany({
      where,
      select: {
        id: true,
        responseData: true,
        metadata: true,
        status: true,
        submittedAt: true,
        completionTime: true,
        isPartial: true,
        user: survey.isAnonymous ? undefined : {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            department: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        submittedAt: 'desc',
      },
      skip: offset,
      take: limitNum,
    }),
    prisma.surveyResponse.count({ where }),
  ]);

  res.json({
    responses,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
}));

export { router as surveysRouter };
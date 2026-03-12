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

const router = Router();

// All routes require authentication
router.use(authenticate);

// Validation schemas
const createUserSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  role: z.enum(['ORG_ADMIN', 'HR_ADMIN', 'MANAGER', 'EMPLOYEE', 'READONLY']),
  jobTitle: z.string().optional(),
  departmentId: z.string().uuid().optional(),
  managerId: z.string().uuid().optional(),
  employeeId: z.string().optional(),
});

const updateUserSchema = createUserSchema.partial();

// Get all users in organization
router.get('/', requireMinimumRole('MANAGER'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const {
    page = '1',
    limit = '10',
    search,
    department,
    role,
    active = 'true',
  } = req.query;

  const pageNum = parseInt(page as string, 10);
  const limitNum = Math.min(parseInt(limit as string, 10), 100);
  const offset = (pageNum - 1) * limitNum;

  const where: any = {
    organizationId: req.user!.organizationId,
    isActive: active === 'true',
  };

  if (search) {
    where.OR = [
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { employeeId: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (department) {
    where.departmentId = department;
  }

  if (role) {
    where.role = role;
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        jobTitle: true,
        employeeId: true,
        startDate: true,
        isActive: true,
        department: {
          select: {
            id: true,
            name: true,
          },
        },
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: [
        { lastName: 'asc' },
        { firstName: 'asc' },
      ],
      skip: offset,
      take: limitNum,
    }),
    prisma.user.count({ where }),
  ]);

  res.json({
    users,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
}));

// Get user by ID
router.get('/:id', requireMinimumRole('EMPLOYEE'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;

  // Users can only see their own profile unless they're managers or higher
  if (req.user!.id !== id && !['ORG_ADMIN', 'HR_ADMIN', 'MANAGER'].includes(req.user!.role)) {
    throw new ValidationError('Access denied');
  }

  const user = await prisma.user.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      jobTitle: true,
      employeeId: true,
      startDate: true,
      lastLoginAt: true,
      preferences: true,
      isActive: true,
      department: {
        select: {
          id: true,
          name: true,
          path: true,
        },
      },
      manager: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      directReports: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          jobTitle: true,
        },
        where: {
          isActive: true,
        },
      },
    },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  res.json({ user });
}));

// Update user
router.put('/:id', requireMinimumRole('HR_ADMIN'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const validatedData = updateUserSchema.parse(req.body);

  // Check if user exists
  const existingUser = await prisma.user.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
    },
  });

  if (!existingUser) {
    throw new NotFoundError('User not found');
  }

  // Validate department if provided
  if (validatedData.departmentId) {
    const department = await prisma.department.findFirst({
      where: {
        id: validatedData.departmentId,
        organizationId: req.user!.organizationId,
      },
    });

    if (!department) {
      throw new ValidationError('Department not found');
    }
  }

  // Validate manager if provided
  if (validatedData.managerId) {
    const manager = await prisma.user.findFirst({
      where: {
        id: validatedData.managerId,
        organizationId: req.user!.organizationId,
        isActive: true,
      },
    });

    if (!manager) {
      throw new ValidationError('Manager not found');
    }
  }

  // Update user
  const updatedUser = await prisma.user.update({
    where: { id },
    data: {
      ...validatedData,
      updatedAt: new Date(),
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      jobTitle: true,
      employeeId: true,
      department: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  logger.info('User updated', {
    userId: id,
    updatedBy: req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.json({
    message: 'User updated successfully',
    user: updatedUser,
  });
}));

// Deactivate user
router.patch('/:id/deactivate', requireMinimumRole('HR_ADMIN'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;

  // Can't deactivate yourself
  if (req.user!.id === id) {
    throw new ValidationError('Cannot deactivate yourself');
  }

  const user = await prisma.user.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
    },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Deactivate user and invalidate sessions
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id },
      data: {
        isActive: false,
        updatedAt: new Date(),
      },
    });

    await tx.userSession.deleteMany({
      where: { userId: id },
    });
  });

  logger.info('User deactivated', {
    userId: id,
    deactivatedBy: req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.json({
    message: 'User deactivated successfully',
  });
}));

// Reactivate user
router.patch('/:id/activate', requireMinimumRole('HR_ADMIN'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;

  const user = await prisma.user.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
    },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  await prisma.user.update({
    where: { id },
    data: {
      isActive: true,
      updatedAt: new Date(),
    },
  });

  logger.info('User reactivated', {
    userId: id,
    reactivatedBy: req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.json({
    message: 'User reactivated successfully',
  });
}));

export { router as usersRouter };
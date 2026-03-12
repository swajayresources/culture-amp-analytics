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
const updateOrganizationSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  industry: z.string().max(100).optional(),
  size: z.enum(['STARTUP', 'SMALL', 'MEDIUM', 'LARGE', 'ENTERPRISE']).optional(),
  country: z.string().length(2).optional(),
  timezone: z.string().max(50).optional(),
  settings: z.record(z.any()).optional(),
});

const createDepartmentSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  parentId: z.string().uuid().optional(),
});

const updateDepartmentSchema = createDepartmentSchema.partial();

// Get current organization details
router.get('/', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const organization = await prisma.organization.findUnique({
    where: { id: req.user!.organizationId },
    select: {
      id: true,
      name: true,
      domain: true,
      industry: true,
      size: true,
      country: true,
      timezone: true,
      subscriptionTier: true,
      settings: true,
      isActive: true,
      createdAt: true,
      _count: {
        select: {
          users: { where: { isActive: true } },
          surveys: true,
          departments: { where: { isActive: true } },
        },
      },
    },
  });

  if (!organization) {
    throw new NotFoundError('Organization not found');
  }

  res.json({ organization });
}));

// Update organization details
router.put('/', requireMinimumRole('ORG_ADMIN'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const validatedData = updateOrganizationSchema.parse(req.body);

  const updatedOrganization = await prisma.organization.update({
    where: { id: req.user!.organizationId },
    data: {
      ...validatedData,
      updatedAt: new Date(),
    },
    select: {
      id: true,
      name: true,
      domain: true,
      industry: true,
      size: true,
      country: true,
      timezone: true,
      settings: true,
    },
  });

  logger.info('Organization updated', {
    organizationId: req.user!.organizationId,
    updatedBy: req.user!.id,
  });

  res.json({
    message: 'Organization updated successfully',
    organization: updatedOrganization,
  });
}));

// Get all departments
router.get('/departments', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { includeInactive = 'false' } = req.query;

  const where: any = {
    organizationId: req.user!.organizationId,
  };

  if (includeInactive !== 'true') {
    where.isActive = true;
  }

  const departments = await prisma.department.findMany({
    where,
    select: {
      id: true,
      name: true,
      description: true,
      level: true,
      path: true,
      isActive: true,
      parentId: true,
      parent: {
        select: {
          id: true,
          name: true,
        },
      },
      children: {
        select: {
          id: true,
          name: true,
          level: true,
        },
        where: {
          isActive: true,
        },
      },
      _count: {
        select: {
          users: { where: { isActive: true } },
        },
      },
    },
    orderBy: {
      path: 'asc',
    },
  });

  res.json({ departments });
}));

// Get department by ID
router.get('/departments/:id', asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;

  const department = await prisma.department.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
    },
    include: {
      parent: {
        select: {
          id: true,
          name: true,
          path: true,
        },
      },
      children: {
        select: {
          id: true,
          name: true,
          level: true,
          path: true,
        },
        where: {
          isActive: true,
        },
      },
      users: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          jobTitle: true,
          role: true,
        },
        where: {
          isActive: true,
        },
      },
    },
  });

  if (!department) {
    throw new NotFoundError('Department not found');
  }

  res.json({ department });
}));

// Create new department
router.post('/departments', requireMinimumRole('HR_ADMIN'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const validatedData = createDepartmentSchema.parse(req.body);

  let parentPath = '';
  let level = 0;

  // Validate parent department if provided
  if (validatedData.parentId) {
    const parent = await prisma.department.findFirst({
      where: {
        id: validatedData.parentId,
        organizationId: req.user!.organizationId,
        isActive: true,
      },
    });

    if (!parent) {
      throw new ValidationError('Parent department not found');
    }

    parentPath = parent.path;
    level = parent.level + 1;
  }

  // Generate path
  const departmentSlug = validatedData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const path = parentPath + '/' + departmentSlug;

  const department = await prisma.department.create({
    data: {
      organizationId: req.user!.organizationId,
      name: validatedData.name,
      description: validatedData.description,
      parentId: validatedData.parentId,
      level,
      path,
    },
    include: {
      parent: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  logger.info('Department created', {
    departmentId: department.id,
    name: department.name,
    createdBy: req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.status(201).json({
    message: 'Department created successfully',
    department,
  });
}));

// Update department
router.put('/departments/:id', requireMinimumRole('HR_ADMIN'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const validatedData = updateDepartmentSchema.parse(req.body);

  const existingDepartment = await prisma.department.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
    },
  });

  if (!existingDepartment) {
    throw new NotFoundError('Department not found');
  }

  // Handle parent change (requires path recalculation)
  if (validatedData.parentId !== undefined && validatedData.parentId !== existingDepartment.parentId) {
    let parentPath = '';
    let level = 0;

    if (validatedData.parentId) {
      const parent = await prisma.department.findFirst({
        where: {
          id: validatedData.parentId,
          organizationId: req.user!.organizationId,
          isActive: true,
        },
      });

      if (!parent) {
        throw new ValidationError('Parent department not found');
      }

      // Prevent circular references
      if (parent.path.startsWith(existingDepartment.path)) {
        throw new ValidationError('Cannot move department to its own child');
      }

      parentPath = parent.path;
      level = parent.level + 1;
    }

    // Update path
    const departmentSlug = (validatedData.name || existingDepartment.name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    validatedData.path = parentPath + '/' + departmentSlug;
    validatedData.level = level;
  }

  const updatedDepartment = await prisma.department.update({
    where: { id },
    data: validatedData,
    include: {
      parent: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  logger.info('Department updated', {
    departmentId: id,
    updatedBy: req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.json({
    message: 'Department updated successfully',
    department: updatedDepartment,
  });
}));

// Deactivate department
router.patch('/departments/:id/deactivate', requireMinimumRole('HR_ADMIN'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;

  const department = await prisma.department.findFirst({
    where: {
      id,
      organizationId: req.user!.organizationId,
    },
    include: {
      users: {
        where: { isActive: true },
      },
      children: {
        where: { isActive: true },
      },
    },
  });

  if (!department) {
    throw new NotFoundError('Department not found');
  }

  // Can't deactivate if has active users or children
  if (department.users.length > 0) {
    throw new ValidationError('Cannot deactivate department with active users. Please reassign users first.');
  }

  if (department.children.length > 0) {
    throw new ValidationError('Cannot deactivate department with active subdepartments.');
  }

  await prisma.department.update({
    where: { id },
    data: {
      isActive: false,
      updatedAt: new Date(),
    },
  });

  logger.info('Department deactivated', {
    departmentId: id,
    deactivatedBy: req.user!.id,
    organizationId: req.user!.organizationId,
  });

  res.json({
    message: 'Department deactivated successfully',
  });
}));

export { router as organizationsRouter };
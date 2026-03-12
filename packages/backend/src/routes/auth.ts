import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../config/database';
import { config } from '../config/environment';
import { logger } from '../utils/logger';
import {
  generateToken,
  authenticate,
  AuthenticatedRequest,
  verifyToken
} from '../middleware/auth';
import {
  ValidationError,
  AuthenticationError,
  ConflictError,
  NotFoundError,
  asyncHandler,
} from '../middleware/errorHandler';

const router = Router();

// Validation schemas
const registerSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  organizationName: z.string().min(1, 'Organization name is required').max(255),
  organizationDomain: z.string().min(1, 'Organization domain is required').max(255),
  jobTitle: z.string().optional(),
  industry: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z.string().min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one lowercase letter, one uppercase letter, and one number'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'New password must contain at least one lowercase letter, one uppercase letter, and one number'),
});

// Register new organization and admin user
router.post('/register', asyncHandler(async (req, res) => {
  const validatedData = registerSchema.parse(req.body);

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: validatedData.email },
  });

  if (existingUser) {
    throw new ConflictError('User with this email already exists');
  }

  // Check if organization domain already exists
  const existingOrg = await prisma.organization.findUnique({
    where: { domain: validatedData.organizationDomain },
  });

  if (existingOrg) {
    throw new ConflictError('Organization with this domain already exists');
  }

  // Hash password
  const passwordHash = await bcrypt.hash(validatedData.password, config.BCRYPT_ROUNDS);

  // Create organization and admin user in a transaction
  const result = await prisma.$transaction(async (tx) => {
    // Create organization
    const organization = await tx.organization.create({
      data: {
        name: validatedData.organizationName,
        domain: validatedData.organizationDomain,
        industry: validatedData.industry,
        subscriptionTier: 'BASIC',
      },
    });

    // Create default HR department
    const hrDepartment = await tx.department.create({
      data: {
        organizationId: organization.id,
        name: 'Human Resources',
        description: 'People operations and talent management',
        level: 0,
        path: '/hr',
      },
    });

    // Create admin user
    const user = await tx.user.create({
      data: {
        organizationId: organization.id,
        departmentId: hrDepartment.id,
        email: validatedData.email,
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        role: 'ORG_ADMIN',
        jobTitle: validatedData.jobTitle || 'Administrator',
        passwordHash,
        emailVerifiedAt: new Date(),
        startDate: new Date(),
        employeeId: `${validatedData.organizationDomain.toUpperCase()}-001`,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        organizationId: true,
        organization: {
          select: {
            name: true,
            domain: true,
          },
        },
      },
    });

    return { user, organization };
  });

  // Generate tokens
  const tokens = generateToken({
    id: result.user.id,
    email: result.user.email,
    organizationId: result.user.organizationId,
    role: result.user.role,
  });

  // Create user session
  await prisma.userSession.create({
    data: {
      userId: result.user.id,
      token: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      ipAddress: req.ip,
      userAgent: req.get('User-Agent') || 'Unknown',
    },
  });

  logger.info('New organization registered', {
    userId: result.user.id,
    organizationId: result.organization.id,
    email: result.user.email,
  });

  res.status(201).json({
    message: 'Organization and admin user created successfully',
    user: {
      id: result.user.id,
      email: result.user.email,
      firstName: result.user.firstName,
      lastName: result.user.lastName,
      role: result.user.role,
      organization: result.user.organization,
    },
    tokens,
  });
}));

// Login
router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);

  // Find user with organization
  const user = await prisma.user.findUnique({
    where: {
      email,
      isActive: true,
    },
    include: {
      organization: {
        select: {
          id: true,
          name: true,
          domain: true,
          isActive: true,
        },
      },
    },
  });

  if (!user || !user.organization.isActive) {
    throw new AuthenticationError('Invalid credentials or inactive account');
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(password, user.passwordHash);
  if (!isValidPassword) {
    throw new AuthenticationError('Invalid credentials');
  }

  // Generate tokens
  const tokens = generateToken({
    id: user.id,
    email: user.email,
    organizationId: user.organizationId,
    role: user.role,
  });

  // Clean up old sessions and create new one
  await prisma.userSession.deleteMany({
    where: {
      userId: user.id,
      expiresAt: {
        lt: new Date(),
      },
    },
  });

  await prisma.userSession.create({
    data: {
      userId: user.id,
      token: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      ipAddress: req.ip,
      userAgent: req.get('User-Agent') || 'Unknown',
    },
  });

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  logger.info('User logged in', {
    userId: user.id,
    email: user.email,
    organizationId: user.organizationId,
  });

  res.json({
    message: 'Login successful',
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      organization: user.organization,
    },
    tokens,
  });
}));

// Refresh token
router.post('/refresh', asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw new AuthenticationError('Refresh token is required');
  }

  // Verify refresh token
  const decoded = verifyToken(refreshToken);

  // Check if session exists and is valid
  const session = await prisma.userSession.findFirst({
    where: {
      userId: decoded.userId,
      token: refreshToken,
      expiresAt: {
        gt: new Date(),
      },
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          organizationId: true,
          isActive: true,
        },
      },
    },
  });

  if (!session || !session.user.isActive) {
    throw new AuthenticationError('Invalid or expired refresh token');
  }

  // Generate new tokens
  const tokens = generateToken({
    id: session.user.id,
    email: session.user.email,
    organizationId: session.user.organizationId,
    role: session.user.role,
  });

  // Update session with new refresh token
  await prisma.userSession.update({
    where: { id: session.id },
    data: {
      token: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
  });

  res.json({
    message: 'Tokens refreshed successfully',
    tokens,
  });
}));

// Logout
router.post('/logout', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const refreshToken = req.body.refreshToken;

  if (refreshToken) {
    // Remove specific session
    await prisma.userSession.deleteMany({
      where: {
        userId: req.user!.id,
        token: refreshToken,
      },
    });
  } else {
    // Remove all sessions for user
    await prisma.userSession.deleteMany({
      where: {
        userId: req.user!.id,
      },
    });
  }

  logger.info('User logged out', {
    userId: req.user!.id,
    email: req.user!.email,
  });

  res.json({
    message: 'Logged out successfully',
  });
}));

// Get current user profile
router.get('/me', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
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
      organization: {
        select: {
          id: true,
          name: true,
          domain: true,
          industry: true,
          subscriptionTier: true,
        },
      },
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
    },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  res.json({
    user,
  });
}));

// Change password
router.put('/change-password', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

  // Get current user
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { passwordHash: true },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Verify current password
  const isValidPassword = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isValidPassword) {
    throw new AuthenticationError('Current password is incorrect');
  }

  // Hash new password
  const newPasswordHash = await bcrypt.hash(newPassword, config.BCRYPT_ROUNDS);

  // Update password
  await prisma.user.update({
    where: { id: req.user!.id },
    data: { passwordHash: newPasswordHash },
  });

  // Invalidate all sessions except current one
  const currentRefreshToken = req.body.refreshToken;
  if (currentRefreshToken) {
    await prisma.userSession.deleteMany({
      where: {
        userId: req.user!.id,
        token: { not: currentRefreshToken },
      },
    });
  }

  logger.info('Password changed', {
    userId: req.user!.id,
    email: req.user!.email,
  });

  res.json({
    message: 'Password changed successfully',
  });
}));

export { router as authRouter };
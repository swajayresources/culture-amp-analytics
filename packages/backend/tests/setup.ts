import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import dotenv from 'dotenv';

// Load test environment variables
dotenv.config({ path: '.env.test' });

const prisma = new PrismaClient();

// Global setup for tests
beforeAll(async () => {
  // Reset test database
  try {
    await prisma.$executeRawUnsafe('DROP SCHEMA IF EXISTS public CASCADE;');
    await prisma.$executeRawUnsafe('CREATE SCHEMA public;');

    // Run migrations
    execSync('npx prisma db push', { env: process.env });
  } catch (error) {
    console.error('Test setup failed:', error);
  }
});

// Clean up after all tests
afterAll(async () => {
  await prisma.$disconnect();
});

// Clean up after each test
afterEach(async () => {
  // Clean up test data
  const tablenames = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename FROM pg_tables WHERE schemaname='public'
  `;

  for (const { tablename } of tablenames) {
    if (tablename !== '_prisma_migrations') {
      try {
        await prisma.$executeRawUnsafe(`TRUNCATE TABLE "${tablename}" CASCADE;`);
      } catch (error) {
        console.log(`Could not truncate ${tablename}`);
      }
    }
  }
});

// Mock external services
jest.mock('@anthropic-ai/sdk', () => ({
  Anthropic: jest.fn().mockImplementation(() => ({
    messages: {
      create: jest.fn().mockResolvedValue({
        content: [{
          type: 'text',
          text: 'Mocked AI response'
        }],
        usage: {
          input_tokens: 10,
          output_tokens: 20
        }
      })
    }
  }))
}));

jest.mock('redis', () => ({
  createClient: jest.fn(() => ({
    connect: jest.fn(),
    disconnect: jest.fn(),
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    flushAll: jest.fn(),
    on: jest.fn(),
  })),
}));

// Export test utilities
export const testDb = prisma;

export const createTestUser = async (overrides = {}) => {
  return await prisma.user.create({
    data: {
      email: 'test@example.com',
      password: 'hashedpassword',
      firstName: 'Test',
      lastName: 'User',
      ...overrides,
    },
  });
};

export const createTestSurvey = async (userId: string, overrides = {}) => {
  return await prisma.survey.create({
    data: {
      title: 'Test Survey',
      description: 'Test Description',
      createdById: userId,
      questions: [
        {
          type: 'TEXT',
          question: 'What is your opinion?',
          required: true,
          order: 1,
        },
      ],
      ...overrides,
    },
  });
};

export const cleanupDatabase = async () => {
  const tablenames = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename FROM pg_tables WHERE schemaname='public'
  `;

  for (const { tablename } of tablenames) {
    if (tablename !== '_prisma_migrations') {
      await prisma.$executeRawUnsafe(`TRUNCATE TABLE "${tablename}" CASCADE;`);
    }
  }
};
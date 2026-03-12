import { describe, it, expect, beforeEach, afterEach, vi, Mock } from 'vitest';
import { SurveyService } from '../../../services/surveyService';
import { PrismaClient } from '@prisma/client';
import { mockDeep, DeepMockProxy } from 'vitest-mock-extended';
import { Survey, SurveyStatus, QuestionType } from '../../../types';

// Mock Prisma client
const mockPrisma = mockDeep<PrismaClient>();

// Mock external dependencies
vi.mock('../../../lib/cache', () => ({
  cache: {
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
    clear: vi.fn(),
  }
}));

vi.mock('../../../lib/eventBus', () => ({
  eventBus: {
    emit: vi.fn(),
  }
}));

describe('SurveyService', () => {
  let surveyService: SurveyService;
  let mockDb: DeepMockProxy<PrismaClient>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockDb = mockPrisma;
    surveyService = new SurveyService(mockDb);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('createSurvey', () => {
    const mockSurveyData = {
      title: 'Employee Engagement Survey',
      description: 'Annual employee engagement survey',
      type: 'engagement' as const,
      status: 'draft' as SurveyStatus,
      settings: {
        allowAnonymous: true,
        requireAuth: false,
        timeLimit: 30,
      },
      questions: [
        {
          id: 'q1',
          type: 'rating' as QuestionType,
          title: 'How satisfied are you with your job?',
          required: true,
          options: {
            scale: 10,
            labels: { min: 'Very Dissatisfied', max: 'Very Satisfied' }
          }
        }
      ],
      createdBy: 'user123'
    };

    const mockCreatedSurvey = {
      id: 'survey123',
      ...mockSurveyData,
      createdAt: new Date(),
      updatedAt: new Date(),
      publishedAt: null,
      version: 1,
    };

    it('should create a new survey successfully', async () => {
      mockDb.survey.create.mockResolvedValueOnce(mockCreatedSurvey as any);

      const result = await surveyService.createSurvey(mockSurveyData);

      expect(mockDb.survey.create).toHaveBeenCalledWith({
        data: {
          title: mockSurveyData.title,
          description: mockSurveyData.description,
          type: mockSurveyData.type,
          status: mockSurveyData.status,
          settings: mockSurveyData.settings,
          questions: mockSurveyData.questions,
          createdBy: mockSurveyData.createdBy,
          version: 1,
        }
      });

      expect(result).toEqual(mockCreatedSurvey);
    });

    it('should validate required fields', async () => {
      const invalidSurveyData = {
        // Missing title
        description: 'Test survey',
        type: 'engagement' as const,
        createdBy: 'user123'
      };

      await expect(surveyService.createSurvey(invalidSurveyData as any))
        .rejects
        .toThrow('Title is required');
    });

    it('should validate question structure', async () => {
      const invalidQuestions = {
        ...mockSurveyData,
        questions: [
          {
            // Missing required fields
            title: 'Invalid question',
          }
        ]
      };

      await expect(surveyService.createSurvey(invalidQuestions as any))
        .rejects
        .toThrow('Question type is required');
    });

    it('should handle database errors gracefully', async () => {
      mockDb.survey.create.mockRejectedValueOnce(new Error('Database connection failed'));

      await expect(surveyService.createSurvey(mockSurveyData))
        .rejects
        .toThrow('Failed to create survey: Database connection failed');
    });
  });

  describe('getSurvey', () => {
    const mockSurvey = {
      id: 'survey123',
      title: 'Test Survey',
      description: 'Test Description',
      type: 'engagement',
      status: 'published' as SurveyStatus,
      settings: {},
      questions: [],
      createdBy: 'user123',
      createdAt: new Date(),
      updatedAt: new Date(),
      publishedAt: new Date(),
      version: 1,
    };

    it('should return survey when found', async () => {
      mockDb.survey.findUnique.mockResolvedValueOnce(mockSurvey as any);

      const result = await surveyService.getSurvey('survey123');

      expect(mockDb.survey.findUnique).toHaveBeenCalledWith({
        where: { id: 'survey123' }
      });

      expect(result).toEqual(mockSurvey);
    });

    it('should return null when survey not found', async () => {
      mockDb.survey.findUnique.mockResolvedValueOnce(null);

      const result = await surveyService.getSurvey('nonexistent');

      expect(result).toBeNull();
    });

    it('should handle database errors', async () => {
      mockDb.survey.findUnique.mockRejectedValueOnce(new Error('Database error'));

      await expect(surveyService.getSurvey('survey123'))
        .rejects
        .toThrow('Failed to fetch survey: Database error');
    });
  });

  describe('updateSurvey', () => {
    const surveyId = 'survey123';
    const updateData = {
      title: 'Updated Survey Title',
      description: 'Updated description',
    };

    const mockExistingSurvey = {
      id: surveyId,
      title: 'Original Title',
      status: 'draft' as SurveyStatus,
      version: 1,
    };

    const mockUpdatedSurvey = {
      ...mockExistingSurvey,
      ...updateData,
      updatedAt: new Date(),
      version: 2,
    };

    it('should update survey successfully', async () => {
      mockDb.survey.findUnique.mockResolvedValueOnce(mockExistingSurvey as any);
      mockDb.survey.update.mockResolvedValueOnce(mockUpdatedSurvey as any);

      const result = await surveyService.updateSurvey(surveyId, updateData);

      expect(mockDb.survey.update).toHaveBeenCalledWith({
        where: { id: surveyId },
        data: {
          ...updateData,
          version: 2,
        }
      });

      expect(result).toEqual(mockUpdatedSurvey);
    });

    it('should throw error when survey not found', async () => {
      mockDb.survey.findUnique.mockResolvedValueOnce(null);

      await expect(surveyService.updateSurvey(surveyId, updateData))
        .rejects
        .toThrow('Survey not found');
    });

    it('should prevent updating published surveys', async () => {
      const publishedSurvey = {
        ...mockExistingSurvey,
        status: 'published' as SurveyStatus,
      };

      mockDb.survey.findUnique.mockResolvedValueOnce(publishedSurvey as any);

      await expect(surveyService.updateSurvey(surveyId, updateData))
        .rejects
        .toThrow('Cannot update published survey');
    });

    it('should increment version number on update', async () => {
      mockDb.survey.findUnique.mockResolvedValueOnce(mockExistingSurvey as any);
      mockDb.survey.update.mockResolvedValueOnce(mockUpdatedSurvey as any);

      await surveyService.updateSurvey(surveyId, updateData);

      expect(mockDb.survey.update).toHaveBeenCalledWith({
        where: { id: surveyId },
        data: {
          ...updateData,
          version: 2,
        }
      });
    });
  });

  describe('publishSurvey', () => {
    const surveyId = 'survey123';
    const mockDraftSurvey = {
      id: surveyId,
      title: 'Test Survey',
      status: 'draft' as SurveyStatus,
      questions: [
        {
          id: 'q1',
          type: 'rating' as QuestionType,
          title: 'Test question',
          required: true,
        }
      ],
    };

    const mockPublishedSurvey = {
      ...mockDraftSurvey,
      status: 'published' as SurveyStatus,
      publishedAt: new Date(),
    };

    it('should publish draft survey successfully', async () => {
      mockDb.survey.findUnique.mockResolvedValueOnce(mockDraftSurvey as any);
      mockDb.survey.update.mockResolvedValueOnce(mockPublishedSurvey as any);

      const result = await surveyService.publishSurvey(surveyId);

      expect(mockDb.survey.update).toHaveBeenCalledWith({
        where: { id: surveyId },
        data: {
          status: 'published',
          publishedAt: expect.any(Date),
        }
      });

      expect(result).toEqual(mockPublishedSurvey);
    });

    it('should validate survey before publishing', async () => {
      const invalidSurvey = {
        ...mockDraftSurvey,
        questions: [], // No questions
      };

      mockDb.survey.findUnique.mockResolvedValueOnce(invalidSurvey as any);

      await expect(surveyService.publishSurvey(surveyId))
        .rejects
        .toThrow('Survey must have at least one question');
    });

    it('should prevent publishing already published surveys', async () => {
      const publishedSurvey = {
        ...mockDraftSurvey,
        status: 'published' as SurveyStatus,
      };

      mockDb.survey.findUnique.mockResolvedValueOnce(publishedSurvey as any);

      await expect(surveyService.publishSurvey(surveyId))
        .rejects
        .toThrow('Survey is already published');
    });
  });

  describe('deleteSurvey', () => {
    const surveyId = 'survey123';

    it('should delete draft survey successfully', async () => {
      const mockSurvey = {
        id: surveyId,
        status: 'draft' as SurveyStatus,
      };

      mockDb.survey.findUnique.mockResolvedValueOnce(mockSurvey as any);
      mockDb.survey.delete.mockResolvedValueOnce(mockSurvey as any);

      await surveyService.deleteSurvey(surveyId);

      expect(mockDb.survey.delete).toHaveBeenCalledWith({
        where: { id: surveyId }
      });
    });

    it('should prevent deleting published surveys', async () => {
      const mockSurvey = {
        id: surveyId,
        status: 'published' as SurveyStatus,
      };

      mockDb.survey.findUnique.mockResolvedValueOnce(mockSurvey as any);

      await expect(surveyService.deleteSurvey(surveyId))
        .rejects
        .toThrow('Cannot delete published survey');
    });

    it('should throw error when survey not found', async () => {
      mockDb.survey.findUnique.mockResolvedValueOnce(null);

      await expect(surveyService.deleteSurvey(surveyId))
        .rejects
        .toThrow('Survey not found');
    });
  });

  describe('getSurveys', () => {
    const mockSurveys = [
      {
        id: 'survey1',
        title: 'Survey 1',
        status: 'published',
        createdAt: new Date('2024-01-01'),
      },
      {
        id: 'survey2',
        title: 'Survey 2',
        status: 'draft',
        createdAt: new Date('2024-01-02'),
      },
    ];

    it('should return paginated surveys', async () => {
      mockDb.survey.findMany.mockResolvedValueOnce(mockSurveys as any);
      mockDb.survey.count.mockResolvedValueOnce(2);

      const result = await surveyService.getSurveys({
        page: 1,
        limit: 10,
      });

      expect(mockDb.survey.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
        where: undefined,
      });

      expect(result).toEqual({
        surveys: mockSurveys,
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('should filter surveys by status', async () => {
      mockDb.survey.findMany.mockResolvedValueOnce([mockSurveys[0]] as any);
      mockDb.survey.count.mockResolvedValueOnce(1);

      await surveyService.getSurveys({
        page: 1,
        limit: 10,
        status: 'published',
      });

      expect(mockDb.survey.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
        where: { status: 'published' },
      });
    });

    it('should search surveys by title', async () => {
      mockDb.survey.findMany.mockResolvedValueOnce([mockSurveys[0]] as any);
      mockDb.survey.count.mockResolvedValueOnce(1);

      await surveyService.getSurveys({
        page: 1,
        limit: 10,
        search: 'Survey 1',
      });

      expect(mockDb.survey.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
        where: {
          OR: [
            { title: { contains: 'Survey 1', mode: 'insensitive' } },
            { description: { contains: 'Survey 1', mode: 'insensitive' } },
          ],
        },
      });
    });
  });

  describe('validateSurveyData', () => {
    it('should validate complete analytics data', () => {
      const validSurvey = {
        title: 'Test Survey',
        description: 'Test Description',
        type: 'engagement' as const,
        questions: [
          {
            id: 'q1',
            type: 'rating' as QuestionType,
            title: 'Test question',
            required: true,
          }
        ],
      };

      expect(() => surveyService.validateSurveyData(validSurvey)).not.toThrow();
    });

    it('should throw error for missing title', () => {
      const invalidSurvey = {
        description: 'Test Description',
        type: 'engagement' as const,
      };

      expect(() => surveyService.validateSurveyData(invalidSurvey as any))
        .toThrow('Title is required');
    });

    it('should validate question structure', () => {
      const surveyWithInvalidQuestions = {
        title: 'Test Survey',
        type: 'engagement' as const,
        questions: [
          {
            title: 'Question without type',
          }
        ],
      };

      expect(() => surveyService.validateSurveyData(surveyWithInvalidQuestions as any))
        .toThrow('Question type is required');
    });

    it('should validate rating question options', () => {
      const surveyWithInvalidRating = {
        title: 'Test Survey',
        type: 'engagement' as const,
        questions: [
          {
            id: 'q1',
            type: 'rating' as QuestionType,
            title: 'Rating question',
            options: {
              scale: 15, // Invalid scale
            }
          }
        ],
      };

      expect(() => surveyService.validateSurveyData(surveyWithInvalidRating as any))
        .toThrow('Rating scale must be between 1 and 10');
    });

    it('should validate multiple choice options', () => {
      const surveyWithInvalidMultipleChoice = {
        title: 'Test Survey',
        type: 'engagement' as const,
        questions: [
          {
            id: 'q1',
            type: 'multiple_choice' as QuestionType,
            title: 'Multiple choice question',
            options: {
              choices: ['Only one option'], // Insufficient options
            }
          }
        ],
      };

      expect(() => surveyService.validateSurveyData(surveyWithInvalidMultipleChoice as any))
        .toThrow('Multiple choice questions must have at least 2 options');
    });
  });

  describe('getSurveyAnalytics', () => {
    const surveyId = 'survey123';
    const mockResponses = [
      {
        id: 'response1',
        surveyId,
        responses: {
          q1: 8,
          q2: 'Very satisfied',
        },
        completedAt: new Date(),
        demographics: {
          department: 'Engineering',
          location: 'New York',
        }
      },
      {
        id: 'response2',
        surveyId,
        responses: {
          q1: 6,
          q2: 'Satisfied',
        },
        completedAt: new Date(),
        demographics: {
          department: 'Marketing',
          location: 'California',
        }
      }
    ];

    it('should calculate survey analytics', async () => {
      mockDb.surveyResponse.findMany.mockResolvedValueOnce(mockResponses as any);

      const analytics = await surveyService.getSurveyAnalytics(surveyId);

      expect(analytics.totalResponses).toBe(2);
      expect(analytics.completionRate).toBeGreaterThan(0);
      expect(analytics.averageScore).toBeCloseTo(7);
      expect(analytics.departmentBreakdown).toHaveProperty('Engineering');
      expect(analytics.departmentBreakdown).toHaveProperty('Marketing');
    });

    it('should handle surveys with no responses', async () => {
      mockDb.surveyResponse.findMany.mockResolvedValueOnce([]);

      const analytics = await surveyService.getSurveyAnalytics(surveyId);

      expect(analytics.totalResponses).toBe(0);
      expect(analytics.completionRate).toBe(0);
      expect(analytics.averageScore).toBeNull();
    });
  });

  describe('cloneSurvey', () => {
    const originalSurveyId = 'survey123';
    const mockOriginalSurvey = {
      id: originalSurveyId,
      title: 'Original Survey',
      description: 'Original description',
      type: 'engagement',
      questions: [
        {
          id: 'q1',
          type: 'rating' as QuestionType,
          title: 'Question 1',
          required: true,
        }
      ],
      settings: {
        allowAnonymous: true,
      },
    };

    const mockClonedSurvey = {
      id: 'survey456',
      title: 'Copy of Original Survey',
      description: 'Original description',
      type: 'engagement',
      status: 'draft',
      questions: [
        {
          id: 'q1_clone',
          type: 'rating' as QuestionType,
          title: 'Question 1',
          required: true,
        }
      ],
      settings: {
        allowAnonymous: true,
      },
      createdBy: 'user123',
    };

    it('should clone survey successfully', async () => {
      mockDb.survey.findUnique.mockResolvedValueOnce(mockOriginalSurvey as any);
      mockDb.survey.create.mockResolvedValueOnce(mockClonedSurvey as any);

      const result = await surveyService.cloneSurvey(originalSurveyId, 'user123');

      expect(mockDb.survey.create).toHaveBeenCalledWith({
        data: {
          title: 'Copy of Original Survey',
          description: mockOriginalSurvey.description,
          type: mockOriginalSurvey.type,
          status: 'draft',
          questions: expect.any(Array),
          settings: mockOriginalSurvey.settings,
          createdBy: 'user123',
          version: 1,
        }
      });

      expect(result).toEqual(mockClonedSurvey);
    });

    it('should throw error when original survey not found', async () => {
      mockDb.survey.findUnique.mockResolvedValueOnce(null);

      await expect(surveyService.cloneSurvey(originalSurveyId, 'user123'))
        .rejects
        .toThrow('Original survey not found');
    });

    it('should generate unique IDs for cloned questions', async () => {
      mockDb.survey.findUnique.mockResolvedValueOnce(mockOriginalSurvey as any);
      mockDb.survey.create.mockResolvedValueOnce(mockClonedSurvey as any);

      await surveyService.cloneSurvey(originalSurveyId, 'user123');

      const createCall = mockDb.survey.create.mock.calls[0][0];
      const clonedQuestions = createCall.data.questions;

      expect(clonedQuestions[0].id).not.toBe(mockOriginalSurvey.questions[0].id);
      expect(clonedQuestions[0].title).toBe(mockOriginalSurvey.questions[0].title);
    });
  });
});
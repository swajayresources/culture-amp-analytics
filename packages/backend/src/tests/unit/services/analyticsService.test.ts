import { describe, it, expect, beforeEach, afterEach, vi, Mock } from 'vitest';
import { AnalyticsService } from '../../../services/analyticsService';
import { PrismaClient } from '@prisma/client';
import { mockDeep, DeepMockProxy } from 'vitest-mock-extended';

// Mock Prisma client
const mockPrisma = mockDeep<PrismaClient>();

// Mock external dependencies
vi.mock('../../../lib/cache', () => ({
  cache: {
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
  }
}));

describe('AnalyticsService', () => {
  let analyticsService: AnalyticsService;
  let mockDb: DeepMockProxy<PrismaClient>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockDb = mockPrisma;
    analyticsService = new AnalyticsService(mockDb);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('getEngagementTrend', () => {
    const mockResponses = [
      {
        id: 'response1',
        completedAt: new Date('2024-01-01'),
        responses: { engagement: 8.5 },
        demographics: { department: 'Engineering' }
      },
      {
        id: 'response2',
        completedAt: new Date('2024-01-15'),
        responses: { engagement: 7.2 },
        demographics: { department: 'Marketing' }
      },
      {
        id: 'response3',
        completedAt: new Date('2024-02-01'),
        responses: { engagement: 9.1 },
        demographics: { department: 'Engineering' }
      }
    ];

    it('should calculate engagement trend over time', async () => {
      mockDb.surveyResponse.findMany.mockResolvedValueOnce(mockResponses as any);

      const result = await analyticsService.getEngagementTrend({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-02-28'),
        granularity: 'monthly'
      });

      expect(result).toHaveLength(2); // January and February
      expect(result[0]).toHaveProperty('date');
      expect(result[0]).toHaveProperty('engagement');
      expect(result[0].engagement).toBeCloseTo(7.85); // Average of 8.5 and 7.2
    });

    it('should filter by department when specified', async () => {
      mockDb.surveyResponse.findMany.mockResolvedValueOnce(
        mockResponses.filter(r => r.demographics.department === 'Engineering') as any
      );

      const result = await analyticsService.getEngagementTrend({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-02-28'),
        department: 'Engineering',
        granularity: 'monthly'
      });

      expect(mockDb.surveyResponse.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            demographics: expect.objectContaining({
              path: ['department'],
              equals: 'Engineering'
            })
          })
        })
      );
    });

    it('should handle different granularities', async () => {
      mockDb.surveyResponse.findMany.mockResolvedValueOnce(mockResponses as any);

      const dailyResult = await analyticsService.getEngagementTrend({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-07'),
        granularity: 'daily'
      });

      const weeklyResult = await analyticsService.getEngagementTrend({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-28'),
        granularity: 'weekly'
      });

      expect(dailyResult.length).toBeGreaterThan(0);
      expect(weeklyResult.length).toBeGreaterThan(0);
    });

    it('should handle empty data gracefully', async () => {
      mockDb.surveyResponse.findMany.mockResolvedValueOnce([]);

      const result = await analyticsService.getEngagementTrend({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        granularity: 'daily'
      });

      expect(result).toEqual([]);
    });
  });

  describe('getSentimentAnalysis', () => {
    const mockSentimentData = [
      {
        id: 'response1',
        responses: {
          feedback: 'I really love working here! Great team and culture.',
          rating: 9
        },
        sentiment: { score: 0.8, magnitude: 0.9 }
      },
      {
        id: 'response2',
        responses: {
          feedback: 'Work is okay, nothing special.',
          rating: 6
        },
        sentiment: { score: 0.1, magnitude: 0.3 }
      },
      {
        id: 'response3',
        responses: {
          feedback: 'Very frustrated with management decisions.',
          rating: 3
        },
        sentiment: { score: -0.7, magnitude: 0.8 }
      }
    ];

    it('should analyze sentiment distribution', async () => {
      mockDb.surveyResponse.findMany.mockResolvedValueOnce(mockSentimentData as any);

      const result = await analyticsService.getSentimentAnalysis({
        surveyId: 'survey123'
      });

      expect(result.overall.averageScore).toBeCloseTo(0.067); // (0.8 + 0.1 - 0.7) / 3
      expect(result.distribution.positive).toBe(1);
      expect(result.distribution.neutral).toBe(1);
      expect(result.distribution.negative).toBe(1);
    });

    it('should extract keywords from feedback', async () => {
      mockDb.surveyResponse.findMany.mockResolvedValueOnce(mockSentimentData as any);

      const result = await analyticsService.getSentimentAnalysis({
        surveyId: 'survey123'
      });

      expect(result.keywords).toContain('team');
      expect(result.keywords).toContain('culture');
      expect(result.keywords).toContain('management');
    });

    it('should correlate sentiment with ratings', async () => {
      mockDb.surveyResponse.findMany.mockResolvedValueOnce(mockSentimentData as any);

      const result = await analyticsService.getSentimentAnalysis({
        surveyId: 'survey123'
      });

      expect(result.ratingCorrelation).toBeDefined();
      expect(result.ratingCorrelation).toBeGreaterThan(0.5); // Positive correlation
    });

    it('should handle time-based sentiment analysis', async () => {
      const timeBasedData = mockSentimentData.map((item, index) => ({
        ...item,
        completedAt: new Date(2024, 0, index + 1) // Jan 1, 2, 3
      }));

      mockDb.surveyResponse.findMany.mockResolvedValueOnce(timeBasedData as any);

      const result = await analyticsService.getSentimentAnalysis({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31')
      });

      expect(result.timeline).toBeDefined();
      expect(result.timeline.length).toBeGreaterThan(0);
    });
  });

  describe('getResponseRates', () => {
    const mockSurveyData = [
      {
        id: 'survey1',
        title: 'Q1 Engagement Survey',
        status: 'published',
        invitations: [
          { id: 'inv1', department: 'Engineering', status: 'sent' },
          { id: 'inv2', department: 'Engineering', status: 'sent' },
          { id: 'inv3', department: 'Marketing', status: 'sent' }
        ],
        responses: [
          { id: 'resp1', demographics: { department: 'Engineering' } },
          { id: 'resp2', demographics: { department: 'Marketing' } }
        ]
      }
    ];

    it('should calculate response rates by department', async () => {
      mockDb.survey.findMany.mockResolvedValueOnce(mockSurveyData as any);

      const result = await analyticsService.getResponseRates({
        groupBy: 'department',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-03-31')
      });

      expect(result).toHaveLength(2); // Engineering and Marketing

      const engineeringData = result.find(r => r.department === 'Engineering');
      expect(engineeringData?.responseRate).toBe(50); // 1 response out of 2 invitations

      const marketingData = result.find(r => r.department === 'Marketing');
      expect(marketingData?.responseRate).toBe(100); // 1 response out of 1 invitation
    });

    it('should calculate overall response rates', async () => {
      mockDb.survey.findMany.mockResolvedValueOnce(mockSurveyData as any);

      const result = await analyticsService.getResponseRates({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-03-31')
      });

      expect(result).toHaveLength(1);
      expect(result[0].responseRate).toBeCloseTo(66.67); // 2 responses out of 3 invitations
    });

    it('should group by different demographics', async () => {
      const mockDataWithLocations = [{
        ...mockSurveyData[0],
        invitations: [
          { id: 'inv1', location: 'New York', status: 'sent' },
          { id: 'inv2', location: 'California', status: 'sent' }
        ],
        responses: [
          { id: 'resp1', demographics: { location: 'New York' } }
        ]
      }];

      mockDb.survey.findMany.mockResolvedValueOnce(mockDataWithLocations as any);

      const result = await analyticsService.getResponseRates({
        groupBy: 'location',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-03-31')
      });

      expect(result.some(r => r.location === 'New York')).toBe(true);
      expect(result.some(r => r.location === 'California')).toBe(true);
    });
  });

  describe('getDepartmentComparison', () => {
    const mockDepartmentData = [
      {
        id: 'response1',
        demographics: {
          department: 'Engineering',
          role: 'Senior Developer',
          tenure: '2-5 years'
        },
        responses: {
          engagement: 8.5,
          satisfaction: 7.8,
          workLifeBalance: 6.5,
          managerEffectiveness: 8.0
        }
      },
      {
        id: 'response2',
        demographics: {
          department: 'Engineering',
          role: 'Junior Developer',
          tenure: '0-2 years'
        },
        responses: {
          engagement: 7.2,
          satisfaction: 7.0,
          workLifeBalance: 8.0,
          managerEffectiveness: 7.5
        }
      },
      {
        id: 'response3',
        demographics: {
          department: 'Marketing',
          role: 'Manager',
          tenure: '5+ years'
        },
        responses: {
          engagement: 9.1,
          satisfaction: 8.5,
          workLifeBalance: 7.0,
          managerEffectiveness: 8.8
        }
      }
    ];

    it('should compare departments across metrics', async () => {
      mockDb.surveyResponse.findMany.mockResolvedValueOnce(mockDepartmentData as any);

      const result = await analyticsService.getDepartmentComparison();

      expect(result).toHaveLength(2); // Engineering and Marketing

      const engineering = result.find(d => d.department === 'Engineering');
      expect(engineering?.engagement).toBeCloseTo(7.85); // Average of 8.5 and 7.2
      expect(engineering?.teamSize).toBe(2);

      const marketing = result.find(d => d.department === 'Marketing');
      expect(marketing?.engagement).toBe(9.1);
      expect(marketing?.teamSize).toBe(1);
    });

    it('should calculate quartile rankings', async () => {
      mockDb.surveyResponse.findMany.mockResolvedValueOnce(mockDepartmentData as any);

      const result = await analyticsService.getDepartmentComparison();

      // Marketing should be in top quartile (highest engagement)
      const marketing = result.find(d => d.department === 'Marketing');
      expect(marketing?.quartile).toBe(1);

      // Engineering should be in lower quartile
      const engineering = result.find(d => d.department === 'Engineering');
      expect(engineering?.quartile).toBeGreaterThan(1);
    });

    it('should identify trending patterns', async () => {
      const historicalData = mockDepartmentData.map(item => ({
        ...item,
        completedAt: new Date('2024-01-01'),
        responses: { ...item.responses, engagement: item.responses.engagement - 1 }
      }));

      const currentData = mockDepartmentData.map(item => ({
        ...item,
        completedAt: new Date('2024-02-01')
      }));

      mockDb.surveyResponse.findMany
        .mockResolvedValueOnce([...historicalData, ...currentData] as any);

      const result = await analyticsService.getDepartmentComparison();

      // All departments should show upward trend
      result.forEach(dept => {
        expect(dept.trend).toBe('up');
      });
    });
  });

  describe('getCompletionFunnel', () => {
    const mockSurvey = {
      id: 'survey123',
      questions: [
        { id: 'q1', title: 'Basic Info', type: 'text' },
        { id: 'q2', title: 'Engagement Rating', type: 'rating' },
        { id: 'q3', title: 'Detailed Feedback', type: 'long_text' },
        { id: 'q4', title: 'Final Thoughts', type: 'text' }
      ]
    };

    const mockResponses = [
      {
        id: 'response1',
        startedAt: new Date('2024-01-01T10:00:00Z'),
        completedAt: new Date('2024-01-01T10:15:00Z'),
        responses: { q1: 'Answer 1', q2: 8, q3: 'Long feedback', q4: 'Final answer' },
        completionSteps: [
          { questionId: 'q1', completedAt: new Date('2024-01-01T10:03:00Z') },
          { questionId: 'q2', completedAt: new Date('2024-01-01T10:07:00Z') },
          { questionId: 'q3', completedAt: new Date('2024-01-01T10:12:00Z') },
          { questionId: 'q4', completedAt: new Date('2024-01-01T10:15:00Z') }
        ]
      },
      {
        id: 'response2',
        startedAt: new Date('2024-01-01T11:00:00Z'),
        completedAt: null,
        responses: { q1: 'Answer 1', q2: 6 },
        completionSteps: [
          { questionId: 'q1', completedAt: new Date('2024-01-01T11:02:00Z') },
          { questionId: 'q2', completedAt: new Date('2024-01-01T11:05:00Z') }
        ]
      }
    ];

    it('should calculate completion funnel stages', async () => {
      mockDb.survey.findUnique.mockResolvedValueOnce(mockSurvey as any);
      mockDb.surveyResponse.findMany.mockResolvedValueOnce(mockResponses as any);

      const result = await analyticsService.getCompletionFunnel('survey123');

      expect(result).toHaveLength(4); // 4 questions

      // First question should have 100% start rate (2 out of 2)
      expect(result[0].started).toBe(2);
      expect(result[0].completed).toBe(2);
      expect(result[0].dropOffRate).toBe(0);

      // Second question should have some completion
      expect(result[1].started).toBe(2);
      expect(result[1].completed).toBe(2);

      // Third question should show drop-off
      expect(result[2].started).toBe(2);
      expect(result[2].completed).toBe(1);
      expect(result[2].dropOffRate).toBe(50);
    });

    it('should calculate average time spent per stage', async () => {
      mockDb.survey.findUnique.mockResolvedValueOnce(mockSurvey as any);
      mockDb.surveyResponse.findMany.mockResolvedValueOnce(mockResponses as any);

      const result = await analyticsService.getCompletionFunnel('survey123');

      // Each stage should have time calculation
      result.forEach(stage => {
        expect(stage.avgTimeSpent).toBeGreaterThan(0);
      });
    });

    it('should identify difficulty levels', async () => {
      mockDb.survey.findUnique.mockResolvedValueOnce(mockSurvey as any);
      mockDb.surveyResponse.findMany.mockResolvedValueOnce(mockResponses as any);

      const result = await analyticsService.getCompletionFunnel('survey123');

      // Questions with high drop-off should be marked as hard
      const hardQuestions = result.filter(stage => stage.difficulty === 'hard');
      expect(hardQuestions.length).toBeGreaterThan(0);
    });

    it('should provide exit reasons analysis', async () => {
      const extendedResponses = mockResponses.map(response => ({
        ...response,
        exitReason: response.completedAt ? null : 'survey_too_long'
      }));

      mockDb.survey.findUnique.mockResolvedValueOnce(mockSurvey as any);
      mockDb.surveyResponse.findMany.mockResolvedValueOnce(extendedResponses as any);

      const result = await analyticsService.getCompletionFunnel('survey123');

      const stageWithDropoff = result.find(stage => stage.dropOffRate > 0);
      expect(stageWithDropoff?.commonExitReasons).toContain('survey_too_long');
    });
  });

  describe('getPerformanceMetrics', () => {
    it('should calculate system performance metrics', async () => {
      const mockMetricsData = {
        avgResponseTime: 250,
        totalRequests: 1000,
        errorRate: 0.01,
        activeUsers: 150,
        memoryUsage: 0.65,
        cpuUsage: 0.45
      };

      // Mock system metrics (would typically come from monitoring service)
      vi.spyOn(analyticsService as any, 'getSystemMetrics')
        .mockResolvedValueOnce(mockMetricsData);

      const result = await analyticsService.getPerformanceMetrics();

      expect(result.responseTime.avg).toBe(250);
      expect(result.errorRate).toBe(1); // Converted to percentage
      expect(result.systemHealth).toBe('healthy');
    });

    it('should identify performance issues', async () => {
      const poorMetricsData = {
        avgResponseTime: 2000, // Slow
        totalRequests: 1000,
        errorRate: 0.05, // High error rate
        activeUsers: 150,
        memoryUsage: 0.95, // High memory usage
        cpuUsage: 0.90 // High CPU usage
      };

      vi.spyOn(analyticsService as any, 'getSystemMetrics')
        .mockResolvedValueOnce(poorMetricsData);

      const result = await analyticsService.getPerformanceMetrics();

      expect(result.systemHealth).toBe('critical');
      expect(result.issues).toContain('High response time');
      expect(result.issues).toContain('High error rate');
      expect(result.issues).toContain('High memory usage');
    });
  });

  describe('generateInsights', () => {
    const mockAnalyticsData = {
      engagementTrend: [
        { date: '2024-01', engagement: 7.5 },
        { date: '2024-02', engagement: 8.0 },
        { date: '2024-03', engagement: 7.8 }
      ],
      sentimentAnalysis: {
        overall: { averageScore: 0.6 },
        distribution: { positive: 60, neutral: 30, negative: 10 }
      },
      responseRates: [
        { department: 'Engineering', responseRate: 75 },
        { department: 'Marketing', responseRate: 85 }
      ]
    };

    it('should generate actionable insights', async () => {
      vi.spyOn(analyticsService, 'getEngagementTrend')
        .mockResolvedValueOnce(mockAnalyticsData.engagementTrend as any);
      vi.spyOn(analyticsService, 'getSentimentAnalysis')
        .mockResolvedValueOnce(mockAnalyticsData.sentimentAnalysis as any);
      vi.spyOn(analyticsService, 'getResponseRates')
        .mockResolvedValueOnce(mockAnalyticsData.responseRates as any);

      const insights = await analyticsService.generateInsights();

      expect(insights.length).toBeGreaterThan(0);
      expect(insights.some(insight => insight.type === 'positive')).toBe(true);
      expect(insights.every(insight => insight.priority)).toBe(true);
    });

    it('should prioritize critical insights', async () => {
      const criticalData = {
        ...mockAnalyticsData,
        engagementTrend: [
          { date: '2024-01', engagement: 8.0 },
          { date: '2024-02', engagement: 6.5 }, // Significant drop
          { date: '2024-03', engagement: 5.8 }
        ],
        sentimentAnalysis: {
          overall: { averageScore: -0.3 }, // Negative sentiment
          distribution: { positive: 15, neutral: 25, negative: 60 }
        }
      };

      vi.spyOn(analyticsService, 'getEngagementTrend')
        .mockResolvedValueOnce(criticalData.engagementTrend as any);
      vi.spyOn(analyticsService, 'getSentimentAnalysis')
        .mockResolvedValueOnce(criticalData.sentimentAnalysis as any);

      const insights = await analyticsService.generateInsights();

      const highPriorityInsights = insights.filter(insight => insight.priority === 'high');
      expect(highPriorityInsights.length).toBeGreaterThan(0);
    });

    it('should provide specific recommendations', async () => {
      vi.spyOn(analyticsService, 'getEngagementTrend')
        .mockResolvedValueOnce(mockAnalyticsData.engagementTrend as any);

      const insights = await analyticsService.generateInsights();

      insights.forEach(insight => {
        expect(insight.recommendation).toBeDefined();
        expect(insight.recommendation.length).toBeGreaterThan(10);
      });
    });
  });

  describe('caching behavior', () => {
    const { cache } = require('../../../lib/cache');

    it('should cache expensive analytics operations', async () => {
      const mockEngagementData = [
        { date: '2024-01', engagement: 7.5 }
      ];

      cache.get.mockResolvedValueOnce(null);
      mockDb.surveyResponse.findMany.mockResolvedValueOnce([]);

      await analyticsService.getEngagementTrend({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        granularity: 'daily'
      });

      expect(cache.set).toHaveBeenCalled();
    });

    it('should return cached results when available', async () => {
      const cachedData = [{ date: '2024-01', engagement: 7.5 }];
      cache.get.mockResolvedValueOnce(cachedData);

      const result = await analyticsService.getEngagementTrend({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        granularity: 'daily'
      });

      expect(result).toEqual(cachedData);
      expect(mockDb.surveyResponse.findMany).not.toHaveBeenCalled();
    });

    it('should invalidate cache when new data is added', async () => {
      await analyticsService.invalidateAnalyticsCache();

      expect(cache.del).toHaveBeenCalledWith(
        expect.stringContaining('analytics:engagement_trend')
      );
    });
  });

  describe('error handling', () => {
    it('should handle database connection errors', async () => {
      mockDb.surveyResponse.findMany.mockRejectedValueOnce(
        new Error('Database connection failed')
      );

      await expect(analyticsService.getEngagementTrend({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        granularity: 'daily'
      })).rejects.toThrow('Failed to fetch engagement trend');
    });

    it('should handle invalid date ranges', async () => {
      await expect(analyticsService.getEngagementTrend({
        startDate: new Date('2024-02-01'),
        endDate: new Date('2024-01-01'), // End before start
        granularity: 'daily'
      })).rejects.toThrow('End date must be after start date');
    });

    it('should validate granularity parameters', async () => {
      await expect(analyticsService.getEngagementTrend({
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        granularity: 'invalid' as any
      })).rejects.toThrow('Invalid granularity');
    });
  });
});
import { claudeClient, ClaudeRequestOptions } from './claudeClient';
import { AIPrompts, PromptContext } from './aiPrompts';
import { prisma } from '../config/database';
import { logger } from '../utils/logger';
import { config } from '../config/environment';
import { createHash } from 'crypto';

export interface SentimentAnalysisResult {
  overallSentiment: {
    score: number;
    label: 'positive' | 'neutral' | 'negative';
    confidence: number;
  };
  emotionalBreakdown: {
    positive: number;
    neutral: number;
    negative: number;
  };
  keyThemes: Array<{
    theme: string;
    mentions: number;
    sentiment: 'positive' | 'neutral' | 'negative';
    examples: string[];
  }>;
  criticalIssues: Array<{
    issue: string;
    severity: 'low' | 'medium' | 'high';
    affectedResponses: number;
    examples: string[];
  }>;
  positiveHighlights: Array<{
    highlight: string;
    mentions: number;
    examples: string[];
  }>;
  actionableInsights: Array<{
    insight: string;
    priority: 'low' | 'medium' | 'high';
    recommendedAction: string;
    expectedImpact: string;
  }>;
  riskIndicators: {
    turnoverRisk: 'low' | 'medium' | 'high';
    burnoutSignals: number;
    conflictSignals: number;
    disengagementSignals: number;
  };
}

export interface SurveyInsightsResult {
  executiveSummary: {
    overallScore: number;
    participationRate: number;
    keyFinding: string;
    urgentActions: string[];
  };
  departmentComparison: Array<{
    department: string;
    score: number;
    ranking: number;
    keyStrengths: string[];
    keyWeaknesses: string[];
    riskLevel: 'low' | 'medium' | 'high';
  }>;
  trendAnalysis: {
    improvingAreas: string[];
    decliningAreas: string[];
    stableAreas: string[];
    emergingIssues: string[];
  };
  engagementDrivers: Array<{
    driver: string;
    impactScore: number;
    currentPerformance: 'excellent' | 'good' | 'fair' | 'poor';
    improvementPotential: 'high' | 'medium' | 'low';
  }>;
  actionPlan: Array<{
    priority: 'critical' | 'high' | 'medium' | 'low';
    action: string;
    owner: string;
    timeline: string;
    expectedOutcome: string;
    successMetrics: string[];
    resources: string[];
  }>;
}

export interface EngagementRiskResult {
  overallRiskAssessment: {
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    riskScore: number;
    confidence: number;
    trendDirection: 'improving' | 'stable' | 'declining';
  };
  individualRiskProfiles: Array<{
    employeeId: string;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    turnoverProbability: number;
    keyRiskFactors: string[];
    protectiveFactors: string[];
    recommendedInterventions: string[];
    managerActions: string[];
    timeframe: 'immediate' | '1-3 months' | '3-6 months' | '6+ months';
  }>;
  interventionStrategy: {
    immediateActions: Array<{
      action: string;
      targetGroup: string;
      expectedImpact: string;
      timeline: string;
      success_metrics: string[];
    }>;
    preventiveMeasures: string[];
    longTermStrategy: string[];
  };
}

export interface ResponseQualityResult {
  overallQualityScore: number;
  qualityDistribution: {
    highQuality: number;
    mediumQuality: number;
    lowQuality: number;
    suspicious: number;
  };
  fraudIndicators: Array<{
    indicator: string;
    severity: 'low' | 'medium' | 'high';
    confidence: number;
    affectedResponses: number;
    description: string;
    recommendation: string;
  }>;
  recommendations: {
    dataFiltering: Array<{
      action: string;
      criteria: string;
      impact: string;
    }>;
    qualityImprovement: Array<{
      suggestion: string;
      rationale: string;
      implementation: string;
    }>;
  };
}

export class AIAnalyticsService {
  private static instance: AIAnalyticsService;
  private processingQueue: Map<string, Promise<any>> = new Map();

  private constructor() {}

  public static getInstance(): AIAnalyticsService {
    if (!AIAnalyticsService.instance) {
      AIAnalyticsService.instance = new AIAnalyticsService();
    }
    return AIAnalyticsService.instance;
  }

  /**
   * Analyze sentiment of open-text responses
   */
  async analyzeSentiment(
    responses: string[],
    context?: PromptContext,
    options?: ClaudeRequestOptions
  ): Promise<SentimentAnalysisResult> {
    const startTime = Date.now();

    try {
      // Filter out empty or very short responses
      const validResponses = responses.filter(r => r && r.trim().length > 10);

      if (validResponses.length === 0) {
        throw new Error('No valid responses provided for sentiment analysis');
      }

      // Split large batches to avoid token limits
      const maxResponsesPerBatch = 20;
      const batches = this.chunkArray(validResponses, maxResponsesPerBatch);

      logger.info('Starting sentiment analysis', {
        totalResponses: validResponses.length,
        batches: batches.length,
        context,
      });

      let aggregatedResults: SentimentAnalysisResult[] = [];

      for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        const prompt = AIPrompts.sentimentAnalysis(batch, context);

        const cacheKey = this.generateCacheKey('sentiment', prompt);
        const requestOptions: ClaudeRequestOptions = {
          ...options,
          cacheKey,
          cacheTTL: 30 * 60 * 1000, // 30 minutes
          maxTokens: 4000,
          temperature: 0.1, // Low temperature for consistent analysis
        };

        const response = await claudeClient.generateCompletion(prompt, requestOptions);

        try {
          const result = JSON.parse(response.content) as SentimentAnalysisResult;
          aggregatedResults.push(result);

          logger.info(`Sentiment analysis batch ${i + 1}/${batches.length} completed`, {
            batchSize: batch.length,
            tokensUsed: response.tokensUsed,
            processingTime: response.processingTime,
          });
        } catch (parseError) {
          logger.error('Failed to parse sentiment analysis response', {
            batch: i + 1,
            error: parseError,
            response: response.content.substring(0, 500),
          });
          throw new Error(`Failed to parse AI response for batch ${i + 1}`);
        }
      }

      // Aggregate results from all batches
      const finalResult = this.aggregateSentimentResults(aggregatedResults);

      const totalTime = Date.now() - startTime;
      logger.info('Sentiment analysis completed', {
        totalResponses: validResponses.length,
        processingTime: totalTime,
        overallSentiment: finalResult.overallSentiment,
      });

      return finalResult;

    } catch (error) {
      logger.error('Sentiment analysis failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        responseCount: responses.length,
        processingTime: Date.now() - startTime,
      });
      throw error;
    }
  }

  /**
   * Generate comprehensive survey insights
   */
  async generateSurveyInsights(
    surveyId: string,
    context?: PromptContext,
    options?: ClaudeRequestOptions
  ): Promise<SurveyInsightsResult> {
    const startTime = Date.now();

    try {
      // Fetch analytics data
      const survey = await prisma.survey.findUnique({
        where: { id: surveyId },
        include: {
          surveyResponses: {
            where: { status: 'SUBMITTED' },
            include: {
              user: {
                select: {
                  role: true,
                  departmentId: true,
                  department: {
                    select: { name: true },
                  },
                },
              },
            },
          },
          surveyAnalytics: true,
          organization: {
            select: { name: true },
          },
        },
      });

      if (!survey) {
        throw new Error(`Survey with ID ${surveyId} not found`);
      }

      // Prepare analytics data for analysis
      const surveyData = this.prepareSurveyDataForAI(survey);
      const enhancedContext: PromptContext = {
        ...context,
        surveyTitle: survey.title,
        surveyCategory: survey.category,
        organizationName: survey.organization.name,
        responseCount: survey.surveyResponses.length,
        timeframe: survey.createdAt.toISOString(),
      };

      const prompt = AIPrompts.surveyInsights(surveyData, enhancedContext);
      const cacheKey = this.generateCacheKey('insights', prompt);

      const requestOptions: ClaudeRequestOptions = {
        ...options,
        cacheKey,
        cacheTTL: 60 * 60 * 1000, // 1 hour
        maxTokens: 4000,
        temperature: 0.2,
      };

      logger.info('Generating survey insights', {
        surveyId,
        responseCount: survey.surveyResponses.length,
        surveyCategory: survey.category,
      });

      const response = await claudeClient.generateCompletion(prompt, requestOptions);

      try {
        const result = JSON.parse(response.content) as SurveyInsightsResult;

        // Store insights in database
        await this.storeInsightsInDatabase(surveyId, result, response);

        const totalTime = Date.now() - startTime;
        logger.info('Survey insights generated successfully', {
          surveyId,
          processingTime: totalTime,
          tokensUsed: response.tokensUsed,
          overallScore: result.executiveSummary.overallScore,
        });

        return result;

      } catch (parseError) {
        logger.error('Failed to parse survey insights response', {
          surveyId,
          error: parseError,
          response: response.content.substring(0, 500),
        });
        throw new Error('Failed to parse AI response for survey insights');
      }

    } catch (error) {
      logger.error('Survey insights generation failed', {
        surveyId,
        error: error instanceof Error ? error.message : 'Unknown error',
        processingTime: Date.now() - startTime,
      });
      throw error;
    }
  }

  /**
   * Predict engagement and turnover risk
   */
  async predictEngagementRisk(
    organizationId: string,
    departmentId?: string,
    options?: ClaudeRequestOptions
  ): Promise<EngagementRiskResult> {
    const startTime = Date.now();

    try {
      // Fetch employee data for risk prediction
      const employees = await this.fetchEmployeeDataForRiskAnalysis(organizationId, departmentId);

      if (employees.length === 0) {
        throw new Error('No employee data available for risk analysis');
      }

      // Anonymize sensitive data
      const anonymizedData = this.anonymizeEmployeeData(employees);

      const context: PromptContext = {
        organizationName: 'Organization', // Anonymized
        departmentName: departmentId ? 'Department' : undefined,
      };

      const prompt = AIPrompts.engagementRiskPrediction(anonymizedData, context);
      const cacheKey = this.generateCacheKey('risk', prompt);

      const requestOptions: ClaudeRequestOptions = {
        ...options,
        cacheKey,
        cacheTTL: 4 * 60 * 60 * 1000, // 4 hours
        maxTokens: 4000,
        temperature: 0.1, // Low temperature for consistent predictions
      };

      logger.info('Predicting engagement risk', {
        organizationId,
        departmentId,
        employeeCount: employees.length,
      });

      const response = await claudeClient.generateCompletion(prompt, requestOptions);

      try {
        const result = JSON.parse(response.content) as EngagementRiskResult;

        // Store risk assessment in database
        await this.storeRiskAssessmentInDatabase(organizationId, result, response);

        const totalTime = Date.now() - startTime;
        logger.info('Engagement risk prediction completed', {
          organizationId,
          processingTime: totalTime,
          riskLevel: result.overallRiskAssessment.riskLevel,
          highRiskCount: result.individualRiskProfiles.filter(p => p.riskLevel === 'high' || p.riskLevel === 'critical').length,
        });

        return result;

      } catch (parseError) {
        logger.error('Failed to parse engagement risk response', {
          organizationId,
          error: parseError,
          response: response.content.substring(0, 500),
        });
        throw new Error('Failed to parse AI response for engagement risk prediction');
      }

    } catch (error) {
      logger.error('Engagement risk prediction failed', {
        organizationId,
        departmentId,
        error: error instanceof Error ? error.message : 'Unknown error',
        processingTime: Date.now() - startTime,
      });
      throw error;
    }
  }

  /**
   * Assess response quality and detect potential fraud
   */
  async assessResponseQuality(
    surveyId: string,
    options?: ClaudeRequestOptions
  ): Promise<ResponseQualityResult> {
    const startTime = Date.now();

    try {
      // Fetch responses with metadata
      const responses = await prisma.surveyResponse.findMany({
        where: { surveyId },
        select: {
          id: true,
          responseData: true,
          metadata: true,
          completionTime: true,
          submittedAt: true,
          startedAt: true,
          ipAddress: true,
          userAgent: true,
        },
      });

      if (responses.length === 0) {
        throw new Error('No responses found for quality assessment');
      }

      // Prepare response data for analysis (anonymized)
      const anonymizedResponses = this.anonymizeResponseData(responses);

      const prompt = AIPrompts.responseQualityAssessment(anonymizedResponses);
      const cacheKey = this.generateCacheKey('quality', prompt);

      const requestOptions: ClaudeRequestOptions = {
        ...options,
        cacheKey,
        cacheTTL: 2 * 60 * 60 * 1000, // 2 hours
        maxTokens: 4000,
        temperature: 0.1,
      };

      logger.info('Assessing response quality', {
        surveyId,
        responseCount: responses.length,
      });

      const response = await claudeClient.generateCompletion(prompt, requestOptions);

      try {
        const result = JSON.parse(response.content) as ResponseQualityResult;

        const totalTime = Date.now() - startTime;
        logger.info('Response quality assessment completed', {
          surveyId,
          processingTime: totalTime,
          overallQualityScore: result.overallQualityScore,
          suspiciousCount: result.qualityDistribution.suspicious,
        });

        return result;

      } catch (parseError) {
        logger.error('Failed to parse response quality assessment', {
          surveyId,
          error: parseError,
          response: response.content.substring(0, 500),
        });
        throw new Error('Failed to parse AI response for response quality assessment');
      }

    } catch (error) {
      logger.error('Response quality assessment failed', {
        surveyId,
        error: error instanceof Error ? error.message : 'Unknown error',
        processingTime: Date.now() - startTime,
      });
      throw error;
    }
  }

  /**
   * Generate manager-specific recommendations
   */
  async generateManagerRecommendations(
    managerId: string,
    options?: ClaudeRequestOptions
  ): Promise<any> {
    const startTime = Date.now();

    try {
      // Fetch manager and team data
      const manager = await prisma.user.findUnique({
        where: { id: managerId },
        include: {
          organization: { select: { name: true } },
          department: { select: { name: true } },
          directReports: {
            where: { isActive: true },
            include: {
              surveyResponses: {
                where: {
                  status: 'SUBMITTED',
                  submittedAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) }, // Last 90 days
                },
                include: {
                  survey: { select: { category: true } },
                },
              },
            },
          },
        },
      });

      if (!manager) {
        throw new Error(`Manager with ID ${managerId} not found`);
      }

      // Prepare team data for analysis (anonymized)
      const teamData = this.prepareTeamDataForAI(manager.directReports);
      const managerProfile = this.prepareManagerProfileForAI(manager);

      const context: PromptContext = {
        departmentName: manager.department?.name,
        organizationName: manager.organization.name,
      };

      const prompt = AIPrompts.managerActionRecommendations(teamData, managerProfile, context);
      const cacheKey = this.generateCacheKey('manager', prompt);

      const requestOptions: ClaudeRequestOptions = {
        ...options,
        cacheKey,
        cacheTTL: 24 * 60 * 60 * 1000, // 24 hours
        maxTokens: 4000,
        temperature: 0.2,
      };

      logger.info('Generating manager recommendations', {
        managerId,
        teamSize: manager.directReports.length,
        departmentName: manager.department?.name,
      });

      const response = await claudeClient.generateCompletion(prompt, requestOptions);

      const result = JSON.parse(response.content);

      const totalTime = Date.now() - startTime;
      logger.info('Manager recommendations generated', {
        managerId,
        processingTime: totalTime,
        teamHealthScore: result.managerInsights?.teamHealthScore,
      });

      return result;

    } catch (error) {
      logger.error('Manager recommendations generation failed', {
        managerId,
        error: error instanceof Error ? error.message : 'Unknown error',
        processingTime: Date.now() - startTime,
      });
      throw error;
    }
  }

  // Helper methods

  private generateCacheKey(type: string, content: string): string {
    const hash = createHash('sha256').update(`${type}:${content}`).digest('hex');
    return `ai_${type}_${hash}`;
  }

  private chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize));
    }
    return chunks;
  }

  private aggregateSentimentResults(results: SentimentAnalysisResult[]): SentimentAnalysisResult {
    if (results.length === 1) return results[0];

    // Aggregate multiple sentiment analysis results
    const aggregated: SentimentAnalysisResult = {
      overallSentiment: {
        score: results.reduce((sum, r) => sum + r.overallSentiment.score, 0) / results.length,
        label: 'neutral', // Will be determined based on aggregated score
        confidence: results.reduce((sum, r) => sum + r.overallSentiment.confidence, 0) / results.length,
      },
      emotionalBreakdown: {
        positive: results.reduce((sum, r) => sum + r.emotionalBreakdown.positive, 0) / results.length,
        neutral: results.reduce((sum, r) => sum + r.emotionalBreakdown.neutral, 0) / results.length,
        negative: results.reduce((sum, r) => sum + r.emotionalBreakdown.negative, 0) / results.length,
      },
      keyThemes: [],
      criticalIssues: [],
      positiveHighlights: [],
      actionableInsights: [],
      riskIndicators: {
        turnoverRisk: 'medium',
        burnoutSignals: results.reduce((sum, r) => sum + r.riskIndicators.burnoutSignals, 0),
        conflictSignals: results.reduce((sum, r) => sum + r.riskIndicators.conflictSignals, 0),
        disengagementSignals: results.reduce((sum, r) => sum + r.riskIndicators.disengagementSignals, 0),
      },
    };

    // Determine overall sentiment label
    if (aggregated.overallSentiment.score > 0.1) {
      aggregated.overallSentiment.label = 'positive';
    } else if (aggregated.overallSentiment.score < -0.1) {
      aggregated.overallSentiment.label = 'negative';
    }

    // Merge themes, issues, highlights, and insights
    results.forEach(result => {
      aggregated.keyThemes.push(...result.keyThemes);
      aggregated.criticalIssues.push(...result.criticalIssues);
      aggregated.positiveHighlights.push(...result.positiveHighlights);
      aggregated.actionableInsights.push(...result.actionableInsights);
    });

    return aggregated;
  }

  private prepareSurveyDataForAI(survey: any): any {
    // Prepare and anonymize analytics data for AI analysis
    const responses = survey.surveyResponses.map((response: any) => ({
      responseData: response.responseData,
      department: response.user?.department?.name || 'Unknown',
      role: response.user?.role || 'Unknown',
      submittedAt: response.submittedAt,
    }));

    return {
      surveyInfo: {
        title: survey.title,
        category: survey.category,
        responseCount: responses.length,
        isAnonymous: survey.isAnonymous,
      },
      responses,
      analytics: survey.surveyAnalytics,
    };
  }

  private async fetchEmployeeDataForRiskAnalysis(organizationId: string, departmentId?: string): Promise<any[]> {
    const where: any = { organizationId, isActive: true };
    if (departmentId) where.departmentId = departmentId;

    return await prisma.user.findMany({
      where,
      select: {
        id: true,
        role: true,
        startDate: true,
        lastLoginAt: true,
        departmentId: true,
        managerId: true,
        surveyResponses: {
          where: {
            status: 'SUBMITTED',
            submittedAt: { gte: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000) }, // Last 6 months
          },
          select: {
            responseData: true,
            submittedAt: true,
            survey: { select: { category: true } },
          },
        },
      },
    });
  }

  private anonymizeEmployeeData(employees: any[]): any[] {
    return employees.map((emp, index) => ({
      employeeId: `emp_${index + 1}`,
      role: emp.role,
      tenure: emp.startDate ? Math.floor((Date.now() - new Date(emp.startDate).getTime()) / (1000 * 60 * 60 * 24 * 365)) : null,
      lastActivity: emp.lastLoginAt ? Math.floor((Date.now() - new Date(emp.lastLoginAt).getTime()) / (1000 * 60 * 60 * 24)) : null,
      hasManager: !!emp.managerId,
      recentSurveyResponses: emp.surveyResponses?.length || 0,
      avgSentiment: this.calculateAverageSentiment(emp.surveyResponses || []),
    }));
  }

  private anonymizeResponseData(responses: any[]): any[] {
    return responses.map((response, index) => ({
      responseId: `resp_${index + 1}`,
      completionTime: response.completionTime,
      responseLength: JSON.stringify(response.responseData).length,
      hasTextResponses: this.hasTextResponses(response.responseData),
      submissionHour: new Date(response.submittedAt).getHours(),
      deviceType: response.metadata?.device || 'unknown',
    }));
  }

  private prepareTeamDataForAI(directReports: any[]): any {
    return {
      teamSize: directReports.length,
      members: directReports.map((member, index) => ({
        memberId: `member_${index + 1}`,
        role: member.role,
        tenure: member.startDate ? Math.floor((Date.now() - new Date(member.startDate).getTime()) / (1000 * 60 * 60 * 24 * 365)) : null,
        recentEngagement: this.calculateEngagementScore(member.surveyResponses || []),
      })),
    };
  }

  private prepareManagerProfileForAI(manager: any): any {
    return {
      role: manager.role,
      department: manager.department?.name || 'Unknown',
      teamSize: manager.directReports?.length || 0,
      managerTenure: manager.startDate ? Math.floor((Date.now() - new Date(manager.startDate).getTime()) / (1000 * 60 * 60 * 24 * 365)) : null,
    };
  }

  private calculateAverageSentiment(responses: any[]): number {
    if (responses.length === 0) return 0;
    // Simplified sentiment calculation - in reality, this would be more sophisticated
    return Math.random() * 2 - 1; // Placeholder
  }

  private hasTextResponses(responseData: any): boolean {
    return Object.values(responseData).some(value => typeof value === 'string' && value.length > 50);
  }

  private calculateEngagementScore(responses: any[]): number {
    if (responses.length === 0) return 0;
    // Simplified engagement calculation - in reality, this would analyze actual response data
    return Math.random() * 100; // Placeholder
  }

  private async storeInsightsInDatabase(surveyId: string, insights: SurveyInsightsResult, response: any): Promise<void> {
    try {
      await prisma.aIInsight.create({
        data: {
          surveyId,
          insightType: 'SURVEY_INSIGHTS',
          title: `Survey Analysis: ${insights.executiveSummary.keyFinding}`,
          description: `Comprehensive analysis with overall score of ${insights.executiveSummary.overallScore}/100`,
          data: insights,
          confidence: 0.85,
          priority: insights.executiveSummary.urgentActions.length > 0 ? 'HIGH' : 'MEDIUM',
          actionable: true,
          recommendedActions: insights.actionPlan.map(action => ({
            action: action.action,
            priority: action.priority,
            timeline: action.timeline,
          })),
        },
      });
    } catch (error) {
      logger.error('Failed to store insights in database', { surveyId, error });
    }
  }

  private async storeRiskAssessmentInDatabase(organizationId: string, riskResult: EngagementRiskResult, response: any): Promise<void> {
    try {
      // Store risk assessment as an insight
      const highRiskCount = riskResult.individualRiskProfiles.filter(p => p.riskLevel === 'high' || p.riskLevel === 'critical').length;

      await prisma.aIInsight.create({
        data: {
          surveyId: null, // Organization-level insight
          insightType: 'ENGAGEMENT_RISK',
          title: `Engagement Risk Assessment: ${riskResult.overallRiskAssessment.riskLevel.toUpperCase()} Risk Level`,
          description: `${highRiskCount} employees at high risk of disengagement or turnover`,
          data: riskResult,
          confidence: riskResult.overallRiskAssessment.confidence,
          priority: riskResult.overallRiskAssessment.riskLevel === 'critical' || riskResult.overallRiskAssessment.riskLevel === 'high' ? 'HIGH' : 'MEDIUM',
          actionable: true,
          recommendedActions: riskResult.interventionStrategy.immediateActions.map(action => ({
            action: action.action,
            targetGroup: action.targetGroup,
            timeline: action.timeline,
          })),
        },
      });
    } catch (error) {
      logger.error('Failed to store risk assessment in database', { organizationId, error });
    }
  }
}

export const aiAnalyticsService = AIAnalyticsService.getInstance();
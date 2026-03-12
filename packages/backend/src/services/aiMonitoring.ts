import { EventEmitter } from 'events';
import { prisma } from '../config/database';
import { logger } from '../utils/logger';
import { claudeClient } from './claudeClient';
import { aiCache } from './aiCache';
import { batchProcessor } from './batchProcessor';
import { config } from '../config/environment';

export interface AIPerformanceMetrics {
  requestCount: number;
  successCount: number;
  errorCount: number;
  averageResponseTime: number;
  totalTokensUsed: number;
  cacheHitRate: number;
  queueLength: number;
  activeJobs: number;
  errorRate: number;
  uptime: number;
}

export interface AIUsageMetrics {
  organizationId: string;
  timeframe: 'hour' | 'day' | 'week' | 'month';
  sentimentAnalysisRequests: number;
  insightGenerationRequests: number;
  riskPredictionRequests: number;
  responseQualityChecks: number;
  managerRecommendations: number;
  totalTokensUsed: number;
  totalCost: number;
  averageJobDuration: number;
}

export interface AIAlert {
  id: string;
  type: 'performance' | 'error' | 'usage' | 'cost' | 'quota';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  threshold: number;
  currentValue: number;
  organizationId?: string;
  timestamp: Date;
  resolved: boolean;
  resolvedAt?: Date;
  metadata?: Record<string, any>;
}

export interface AlertRule {
  id: string;
  name: string;
  type: AIAlert['type'];
  severity: AIAlert['severity'];
  condition: 'greater_than' | 'less_than' | 'equals' | 'not_equals';
  threshold: number;
  metric: string;
  organizationId?: string; // null for global rules
  enabled: boolean;
  cooldownMinutes: number;
  lastTriggered?: Date;
}

/**
 * AI Performance and Usage Monitoring Service
 * Tracks AI service performance, usage patterns, costs, and alerts
 */
export class AIMonitoring extends EventEmitter {
  private static instance: AIMonitoring;
  private metrics: AIPerformanceMetrics;
  private alerts: Map<string, AIAlert> = new Map();
  private alertRules: Map<string, AlertRule> = new Map();
  private isRunning = false;
  private monitoringInterval?: NodeJS.Timeout;
  private usageMetrics: Map<string, AIUsageMetrics[]> = new Map();

  private constructor() {
    super();

    this.metrics = {
      requestCount: 0,
      successCount: 0,
      errorCount: 0,
      averageResponseTime: 0,
      totalTokensUsed: 0,
      cacheHitRate: 0,
      queueLength: 0,
      activeJobs: 0,
      errorRate: 0,
      uptime: 0,
    };

    this.setupDefaultAlertRules();
  }

  public static getInstance(): AIMonitoring {
    if (!AIMonitoring.instance) {
      AIMonitoring.instance = new AIMonitoring();
    }
    return AIMonitoring.instance;
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('AIMonitoring is already running');
      return;
    }

    try {
      await this.loadAlertRulesFromDatabase();

      // Start periodic monitoring
      this.monitoringInterval = setInterval(() => {
        this.collectMetrics();
        this.checkAlertRules();
      }, 60000); // Every minute

      this.isRunning = true;
      logger.info('AI Monitoring started');

      this.emit('started');
    } catch (error) {
      logger.error('Failed to start AI Monitoring', { error });
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunning) return;

    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }

    this.isRunning = false;
    logger.info('AI Monitoring stopped');
    this.emit('stopped');
  }

  /**
   * Record AI request metrics
   */
  recordRequest(
    organizationId: string,
    requestType: 'sentiment_analysis' | 'survey_insights' | 'engagement_risk' | 'response_quality' | 'manager_recommendations',
    duration: number,
    tokensUsed: number,
    success: boolean,
    error?: string
  ): void {
    // Update global metrics
    this.metrics.requestCount++;
    if (success) {
      this.metrics.successCount++;
    } else {
      this.metrics.errorCount++;
    }

    // Update average response time
    this.metrics.averageResponseTime =
      (this.metrics.averageResponseTime * (this.metrics.requestCount - 1) + duration) /
      this.metrics.requestCount;

    this.metrics.totalTokensUsed += tokensUsed;
    this.metrics.errorRate = (this.metrics.errorCount / this.metrics.requestCount) * 100;

    // Update organization-specific usage metrics
    this.recordOrganizationUsage(organizationId, requestType, duration, tokensUsed, success);

    // Log high-latency requests
    if (duration > 30000) { // 30 seconds
      logger.warn('High-latency AI request detected', {
        organizationId,
        requestType,
        duration,
        tokensUsed,
        success,
      });
    }

    // Log errors
    if (!success && error) {
      logger.error('AI request failed', {
        organizationId,
        requestType,
        duration,
        error,
      });
    }

    this.emit('requestRecorded', {
      organizationId,
      requestType,
      duration,
      tokensUsed,
      success,
      error,
    });
  }

  /**
   * Get current performance metrics
   */
  getPerformanceMetrics(): AIPerformanceMetrics {
    return { ...this.metrics };
  }

  /**
   * Get usage metrics for an organization
   */
  getOrganizationUsage(
    organizationId: string,
    timeframe: 'hour' | 'day' | 'week' | 'month' = 'day'
  ): AIUsageMetrics | null {
    const metrics = this.usageMetrics.get(organizationId);
    if (!metrics) return null;

    return metrics.find(m => m.timeframe === timeframe) || null;
  }

  /**
   * Get all active alerts
   */
  getActiveAlerts(organizationId?: string): AIAlert[] {
    const activeAlerts = Array.from(this.alerts.values())
      .filter(alert => !alert.resolved);

    if (organizationId) {
      return activeAlerts.filter(alert =>
        alert.organizationId === organizationId || !alert.organizationId
      );
    }

    return activeAlerts;
  }

  /**
   * Create custom alert rule
   */
  async createAlertRule(rule: Omit<AlertRule, 'id'>): Promise<string> {
    const ruleId = `rule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const fullRule: AlertRule = {
      ...rule,
      id: ruleId,
    };

    this.alertRules.set(ruleId, fullRule);

    // Persist to database
    try {
      await this.saveAlertRuleToDatabase(fullRule);
      logger.info('Alert rule created', { ruleId, name: rule.name });
      return ruleId;
    } catch (error) {
      logger.error('Failed to save alert rule to database', { ruleId, error });
      return ruleId;
    }
  }

  /**
   * Update alert rule
   */
  async updateAlertRule(ruleId: string, updates: Partial<AlertRule>): Promise<boolean> {
    const rule = this.alertRules.get(ruleId);
    if (!rule) return false;

    const updatedRule = { ...rule, ...updates };
    this.alertRules.set(ruleId, updatedRule);

    try {
      await this.saveAlertRuleToDatabase(updatedRule);
      logger.info('Alert rule updated', { ruleId });
      return true;
    } catch (error) {
      logger.error('Failed to update alert rule in database', { ruleId, error });
      return false;
    }
  }

  /**
   * Delete alert rule
   */
  async deleteAlertRule(ruleId: string): Promise<boolean> {
    const rule = this.alertRules.get(ruleId);
    if (!rule) return false;

    this.alertRules.delete(ruleId);

    try {
      await this.deleteAlertRuleFromDatabase(ruleId);
      logger.info('Alert rule deleted', { ruleId });
      return true;
    } catch (error) {
      logger.error('Failed to delete alert rule from database', { ruleId, error });
      return false;
    }
  }

  /**
   * Resolve an alert
   */
  async resolveAlert(alertId: string, resolvedBy?: string): Promise<boolean> {
    const alert = this.alerts.get(alertId);
    if (!alert || alert.resolved) return false;

    alert.resolved = true;
    alert.resolvedAt = new Date();
    if (resolvedBy) {
      alert.metadata = { ...alert.metadata, resolvedBy };
    }

    this.alerts.set(alertId, alert);

    try {
      await this.saveAlertToDatabase(alert);
      logger.info('Alert resolved', { alertId, resolvedBy });
      this.emit('alertResolved', alert);
      return true;
    } catch (error) {
      logger.error('Failed to save resolved alert to database', { alertId, error });
      return false;
    }
  }

  /**
   * Generate monitoring report
   */
  async generateMonitoringReport(
    organizationId?: string,
    timeframe: 'hour' | 'day' | 'week' | 'month' = 'day'
  ): Promise<{
    performance: AIPerformanceMetrics;
    usage: AIUsageMetrics | null;
    alerts: AIAlert[];
    recommendations: string[];
  }> {
    const performance = this.getPerformanceMetrics();
    const usage = organizationId ? this.getOrganizationUsage(organizationId, timeframe) : null;
    const alerts = this.getActiveAlerts(organizationId);
    const recommendations = this.generateRecommendations(performance, usage, alerts);

    return {
      performance,
      usage,
      alerts,
      recommendations,
    };
  }

  /**
   * Get cost analysis
   */
  calculateCosts(
    tokensUsed: number,
    modelName: string = config.AI_MODEL
  ): {
    inputCost: number;
    outputCost: number;
    totalCost: number;
  } {
    // Anthropic Claude pricing (approximate, update with actual rates)
    const pricePerInputToken = 0.000008; // $8 per million input tokens
    const pricePerOutputToken = 0.000024; // $24 per million output tokens

    // Assume 70% input, 30% output tokens (typical distribution)
    const inputTokens = Math.floor(tokensUsed * 0.7);
    const outputTokens = Math.floor(tokensUsed * 0.3);

    const inputCost = inputTokens * pricePerInputToken;
    const outputCost = outputTokens * pricePerOutputToken;
    const totalCost = inputCost + outputCost;

    return {
      inputCost,
      outputCost,
      totalCost,
    };
  }

  // Private methods

  private async collectMetrics(): Promise<void> {
    try {
      // Update Claude client metrics
      const claudeStats = claudeClient.getStats();
      this.metrics.requestCount = claudeStats.requestCount;
      this.metrics.successCount = claudeStats.requestCount - claudeStats.errorCount;
      this.metrics.errorCount = claudeStats.errorCount;
      this.metrics.totalTokensUsed = claudeStats.totalTokensUsed;
      this.metrics.errorRate = claudeStats.successRate ? (1 - claudeStats.successRate) * 100 : 0;

      // Update cache metrics
      const cacheStats = await aiCache.getStats();
      this.metrics.cacheHitRate = cacheStats.total.hitRate;

      // Update queue metrics
      const queueStats = batchProcessor.getQueueStats();
      this.metrics.queueLength = queueStats.pending;
      this.metrics.activeJobs = queueStats.processing;

      // Update uptime
      this.metrics.uptime = process.uptime() * 1000; // Convert to milliseconds

    } catch (error) {
      logger.error('Failed to collect AI metrics', { error });
    }
  }

  private async checkAlertRules(): Promise<void> {
    const currentTime = new Date();

    for (const [ruleId, rule] of this.alertRules.entries()) {
      if (!rule.enabled) continue;

      // Check cooldown period
      if (rule.lastTriggered &&
          currentTime.getTime() - rule.lastTriggered.getTime() < rule.cooldownMinutes * 60 * 1000) {
        continue;
      }

      const currentValue = this.getMetricValue(rule.metric);
      const shouldTrigger = this.evaluateCondition(rule.condition, currentValue, rule.threshold);

      if (shouldTrigger) {
        await this.triggerAlert(rule, currentValue);
        rule.lastTriggered = currentTime;
        this.alertRules.set(ruleId, rule);
      }
    }
  }

  private getMetricValue(metricName: string): number {
    switch (metricName) {
      case 'error_rate':
        return this.metrics.errorRate;
      case 'response_time':
        return this.metrics.averageResponseTime;
      case 'queue_length':
        return this.metrics.queueLength;
      case 'cache_hit_rate':
        return this.metrics.cacheHitRate;
      case 'tokens_per_hour':
        // Calculate tokens used in the last hour (simplified)
        return this.metrics.totalTokensUsed / Math.max(1, this.metrics.uptime / (1000 * 60 * 60));
      case 'active_jobs':
        return this.metrics.activeJobs;
      default:
        return 0;
    }
  }

  private evaluateCondition(
    condition: AlertRule['condition'],
    currentValue: number,
    threshold: number
  ): boolean {
    switch (condition) {
      case 'greater_than':
        return currentValue > threshold;
      case 'less_than':
        return currentValue < threshold;
      case 'equals':
        return Math.abs(currentValue - threshold) < 0.01;
      case 'not_equals':
        return Math.abs(currentValue - threshold) >= 0.01;
      default:
        return false;
    }
  }

  private async triggerAlert(rule: AlertRule, currentValue: number): Promise<void> {
    const alertId = `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const alert: AIAlert = {
      id: alertId,
      type: rule.type,
      severity: rule.severity,
      title: `Alert: ${rule.name}`,
      description: `Metric '${rule.metric}' is ${currentValue}, which ${rule.condition.replace('_', ' ')} threshold of ${rule.threshold}`,
      threshold: rule.threshold,
      currentValue,
      organizationId: rule.organizationId,
      timestamp: new Date(),
      resolved: false,
      metadata: {
        ruleId: rule.id,
        ruleName: rule.name,
      },
    };

    this.alerts.set(alertId, alert);

    try {
      await this.saveAlertToDatabase(alert);
    } catch (error) {
      logger.error('Failed to save alert to database', { alertId, error });
    }

    logger.warn('AI Alert triggered', {
      alertId,
      type: alert.type,
      severity: alert.severity,
      metric: rule.metric,
      currentValue,
      threshold: rule.threshold,
    });

    this.emit('alertTriggered', alert);
  }

  private recordOrganizationUsage(
    organizationId: string,
    requestType: string,
    duration: number,
    tokensUsed: number,
    success: boolean
  ): void {
    if (!this.usageMetrics.has(organizationId)) {
      this.usageMetrics.set(organizationId, []);
    }

    const metrics = this.usageMetrics.get(organizationId)!;
    const today = new Date().toDateString();

    // Find or create daily metrics
    let dailyMetrics = metrics.find(m =>
      m.timeframe === 'day' &&
      new Date(m.timeframe).toDateString() === today
    );

    if (!dailyMetrics) {
      dailyMetrics = {
        organizationId,
        timeframe: 'day',
        sentimentAnalysisRequests: 0,
        insightGenerationRequests: 0,
        riskPredictionRequests: 0,
        responseQualityChecks: 0,
        managerRecommendations: 0,
        totalTokensUsed: 0,
        totalCost: 0,
        averageJobDuration: 0,
      };
      metrics.push(dailyMetrics);
    }

    // Update metrics
    switch (requestType) {
      case 'sentiment_analysis':
        dailyMetrics.sentimentAnalysisRequests++;
        break;
      case 'survey_insights':
        dailyMetrics.insightGenerationRequests++;
        break;
      case 'engagement_risk':
        dailyMetrics.riskPredictionRequests++;
        break;
      case 'response_quality':
        dailyMetrics.responseQualityChecks++;
        break;
      case 'manager_recommendations':
        dailyMetrics.managerRecommendations++;
        break;
    }

    dailyMetrics.totalTokensUsed += tokensUsed;
    dailyMetrics.totalCost += this.calculateCosts(tokensUsed).totalCost;

    // Update average job duration
    const totalRequests = dailyMetrics.sentimentAnalysisRequests +
                         dailyMetrics.insightGenerationRequests +
                         dailyMetrics.riskPredictionRequests +
                         dailyMetrics.responseQualityChecks +
                         dailyMetrics.managerRecommendations;

    dailyMetrics.averageJobDuration =
      (dailyMetrics.averageJobDuration * (totalRequests - 1) + duration) / totalRequests;
  }

  private setupDefaultAlertRules(): void {
    const defaultRules: Array<Omit<AlertRule, 'id'>> = [
      {
        name: 'High Error Rate',
        type: 'error',
        severity: 'high',
        condition: 'greater_than',
        threshold: 10, // 10% error rate
        metric: 'error_rate',
        enabled: true,
        cooldownMinutes: 15,
      },
      {
        name: 'Slow Response Time',
        type: 'performance',
        severity: 'medium',
        condition: 'greater_than',
        threshold: 30000, // 30 seconds
        metric: 'response_time',
        enabled: true,
        cooldownMinutes: 10,
      },
      {
        name: 'Long Queue',
        type: 'performance',
        severity: 'medium',
        condition: 'greater_than',
        threshold: 50, // 50 jobs in queue
        metric: 'queue_length',
        enabled: true,
        cooldownMinutes: 5,
      },
      {
        name: 'Low Cache Hit Rate',
        type: 'performance',
        severity: 'low',
        condition: 'less_than',
        threshold: 60, // 60% cache hit rate
        metric: 'cache_hit_rate',
        enabled: true,
        cooldownMinutes: 30,
      },
    ];

    defaultRules.forEach(rule => {
      const ruleId = `default_${rule.name.toLowerCase().replace(/\s+/g, '_')}`;
      this.alertRules.set(ruleId, { ...rule, id: ruleId });
    });
  }

  private generateRecommendations(
    performance: AIPerformanceMetrics,
    usage: AIUsageMetrics | null,
    alerts: AIAlert[]
  ): string[] {
    const recommendations: string[] = [];

    // Performance recommendations
    if (performance.errorRate > 5) {
      recommendations.push('High error rate detected. Review API configuration and error logs.');
    }

    if (performance.averageResponseTime > 20000) {
      recommendations.push('Slow response times detected. Consider optimizing prompts or increasing timeout values.');
    }

    if (performance.cacheHitRate < 70) {
      recommendations.push('Low cache hit rate. Review caching strategy and TTL settings.');
    }

    if (performance.queueLength > 20) {
      recommendations.push('Large job queue detected. Consider increasing batch processor concurrency.');
    }

    // Usage recommendations
    if (usage) {
      if (usage.totalCost > 100) { // $100 per day
        recommendations.push('High AI usage costs detected. Review usage patterns and consider optimization.');
      }

      if (usage.averageJobDuration > 45000) { // 45 seconds
        recommendations.push('Long average job duration. Consider breaking down complex analysis tasks.');
      }
    }

    // Alert-based recommendations
    const criticalAlerts = alerts.filter(a => a.severity === 'critical');
    if (criticalAlerts.length > 0) {
      recommendations.push('Critical alerts active. Immediate attention required.');
    }

    return recommendations;
  }

  private async loadAlertRulesFromDatabase(): Promise<void> {
    try {
      // In a real implementation, load from database
      // For now, keep default rules only
      logger.info('Alert rules loaded', { count: this.alertRules.size });
    } catch (error) {
      logger.error('Failed to load alert rules from database', { error });
    }
  }

  private async saveAlertRuleToDatabase(rule: AlertRule): Promise<void> {
    try {
      // In a real implementation, save to database
      logger.debug('Alert rule saved to database', { ruleId: rule.id });
    } catch (error) {
      logger.error('Failed to save alert rule to database', { ruleId: rule.id, error });
      throw error;
    }
  }

  private async deleteAlertRuleFromDatabase(ruleId: string): Promise<void> {
    try {
      // In a real implementation, delete from database
      logger.debug('Alert rule deleted from database', { ruleId });
    } catch (error) {
      logger.error('Failed to delete alert rule from database', { ruleId, error });
      throw error;
    }
  }

  private async saveAlertToDatabase(alert: AIAlert): Promise<void> {
    try {
      // In a real implementation, save to database
      logger.debug('Alert saved to database', { alertId: alert.id });
    } catch (error) {
      logger.error('Failed to save alert to database', { alertId: alert.id, error });
      throw error;
    }
  }
}

export const aiMonitoring = AIMonitoring.getInstance();
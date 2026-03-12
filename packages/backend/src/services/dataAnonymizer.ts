import { createHash, randomBytes } from 'crypto';
import { logger } from '../utils/logger';

export interface AnonymizationOptions {
  preserveStructure?: boolean; // Keep data structure intact
  saltLength?: number; // Length of salt for hashing
  preservePatterns?: string[]; // Patterns to preserve (e.g., email format)
  anonymizeNumbers?: boolean; // Anonymize numeric values
  preserveLength?: boolean; // Preserve original length of strings
  customMask?: string; // Custom mask character
}

export interface AnonymizationResult {
  data: any;
  mappings: Record<string, string>; // Original to anonymized mappings
  metadata: {
    fieldsAnonymized: string[];
    anonymizationMethod: string;
    timestamp: number;
    preservedStructure: boolean;
  };
}

/**
 * Data Anonymization Service for AI Processing
 * Ensures PII protection while maintaining data utility for analysis
 */
export class DataAnonymizer {
  private static instance: DataAnonymizer;
  private saltCache = new Map<string, string>();
  private anonymizationMappings = new Map<string, string>();

  private constructor() {}

  public static getInstance(): DataAnonymizer {
    if (!DataAnonymizer.instance) {
      DataAnonymizer.instance = new DataAnonymizer();
    }
    return DataAnonymizer.instance;
  }

  /**
   * Anonymize survey response data for AI analysis
   */
  anonymizeSurveyResponses(
    responses: any[],
    options: AnonymizationOptions = {}
  ): AnonymizationResult {
    const startTime = Date.now();
    const {
      preserveStructure = true,
      saltLength = 16,
      anonymizeNumbers = false,
      preserveLength = true,
      customMask = '*',
    } = options;

    try {
      const anonymizedResponses = [];
      const mappings: Record<string, string> = {};
      const fieldsAnonymized: string[] = [];

      for (let i = 0; i < responses.length; i++) {
        const response = responses[i];
        const anonymizedResponse: any = {
          responseId: this.generateAnonymousId(`response_${i}`, saltLength),
        };

        // Anonymize response data
        if (response.responseData) {
          anonymizedResponse.responseData = this.anonymizeObject(
            response.responseData,
            mappings,
            fieldsAnonymized,
            options
          );
        }

        // Anonymize user information if present
        if (response.user) {
          anonymizedResponse.user = {
            id: this.generateAnonymousId(response.user.id, saltLength),
            role: response.user.role, // Keep role for analysis
            department: response.user.department?.name
              ? this.anonymizeDepartmentName(response.user.department.name)
              : 'Unknown',
          };
          fieldsAnonymized.push('user.id', 'user.department');
        }

        // Preserve metadata structure but anonymize sensitive data
        if (response.metadata) {
          anonymizedResponse.metadata = {
            device: response.metadata.device || 'unknown',
            browser: response.metadata.browser || 'unknown',
            // Remove IP addresses and other identifiers
          };
        }

        // Preserve timing information
        if (response.submittedAt) {
          anonymizedResponse.submittedAt = response.submittedAt;
        }

        if (response.completionTime) {
          anonymizedResponse.completionTime = response.completionTime;
        }

        anonymizedResponses.push(anonymizedResponse);
      }

      const processingTime = Date.now() - startTime;
      logger.info('Survey responses anonymized', {
        responseCount: responses.length,
        fieldsAnonymized: fieldsAnonymized.length,
        processingTime,
      });

      return {
        data: anonymizedResponses,
        mappings,
        metadata: {
          fieldsAnonymized: Array.from(new Set(fieldsAnonymized)),
          anonymizationMethod: 'hash_and_mask',
          timestamp: Date.now(),
          preservedStructure: preserveStructure,
        },
      };

    } catch (error) {
      logger.error('Survey response anonymization failed', { error });
      throw new Error('Failed to anonymize survey responses');
    }
  }

  /**
   * Anonymize employee data for risk analysis
   */
  anonymizeEmployeeData(
    employees: any[],
    options: AnonymizationOptions = {}
  ): AnonymizationResult {
    const startTime = Date.now();
    const { saltLength = 16 } = options;

    try {
      const anonymizedEmployees = [];
      const mappings: Record<string, string> = {};
      const fieldsAnonymized: string[] = [];

      for (let i = 0; i < employees.length; i++) {
        const employee = employees[i];
        const anonymizedEmployee: any = {
          employeeId: this.generateAnonymousId(`emp_${i}`, saltLength),
          role: employee.role, // Keep for analysis
          tenure: this.calculateTenure(employee.startDate),
          lastActivity: employee.lastLoginAt
            ? this.calculateDaysSince(employee.lastLoginAt)
            : null,
          hasManager: !!employee.managerId,
          departmentType: this.anonymizeDepartmentName(
            employee.department?.name || 'Unknown'
          ),
        };

        // Anonymize survey response patterns
        if (employee.surveyResponses) {
          anonymizedEmployee.surveyActivity = {
            responseCount: employee.surveyResponses.length,
            avgResponseTime: this.calculateAverageResponseTime(employee.surveyResponses),
            lastResponseDate: this.getLastResponseDate(employee.surveyResponses),
            engagementTrend: this.calculateEngagementTrend(employee.surveyResponses),
          };
        }

        fieldsAnonymized.push('employeeId', 'department', 'personalInfo');
        anonymizedEmployees.push(anonymizedEmployee);
      }

      const processingTime = Date.now() - startTime;
      logger.info('Employee data anonymized', {
        employeeCount: employees.length,
        fieldsAnonymized: fieldsAnonymized.length,
        processingTime,
      });

      return {
        data: anonymizedEmployees,
        mappings,
        metadata: {
          fieldsAnonymized: Array.from(new Set(fieldsAnonymized)),
          anonymizationMethod: 'hash_and_aggregate',
          timestamp: Date.now(),
          preservedStructure: true,
        },
      };

    } catch (error) {
      logger.error('Employee data anonymization failed', { error });
      throw new Error('Failed to anonymize employee data');
    }
  }

  /**
   * Anonymize text responses while preserving sentiment
   */
  anonymizeTextResponses(
    textResponses: string[],
    options: AnonymizationOptions = {}
  ): AnonymizationResult {
    const startTime = Date.now();
    const {
      preserveLength = true,
      preservePatterns = ['email', 'phone', 'date'],
    } = options;

    try {
      const anonymizedTexts = [];
      const mappings: Record<string, string> = {};
      const fieldsAnonymized = ['personalIdentifiers', 'specificNames'];

      for (const text of textResponses) {
        let anonymizedText = text;

        // Remove or mask personal identifiers
        anonymizedText = this.maskPersonalIdentifiers(anonymizedText, mappings);

        // Preserve sentiment-carrying words while anonymizing names
        anonymizedText = this.anonymizeNamesInText(anonymizedText, mappings);

        // Mask specific company/product names
        anonymizedText = this.maskCompanyNames(anonymizedText, mappings);

        // Preserve length if required
        if (preserveLength && anonymizedText.length !== text.length) {
          const diff = text.length - anonymizedText.length;
          if (diff > 0) {
            anonymizedText += ' '.repeat(diff);
          } else if (diff < 0) {
            anonymizedText = anonymizedText.substring(0, text.length);
          }
        }

        anonymizedTexts.push(anonymizedText);
      }

      const processingTime = Date.now() - startTime;
      logger.info('Text responses anonymized', {
        textCount: textResponses.length,
        processingTime,
      });

      return {
        data: anonymizedTexts,
        mappings,
        metadata: {
          fieldsAnonymized,
          anonymizationMethod: 'text_masking',
          timestamp: Date.now(),
          preservedStructure: true,
        },
      };

    } catch (error) {
      logger.error('Text response anonymization failed', { error });
      throw new Error('Failed to anonymize text responses');
    }
  }

  /**
   * Anonymize manager and team data
   */
  anonymizeManagerData(
    managerData: any,
    options: AnonymizationOptions = {}
  ): AnonymizationResult {
    const startTime = Date.now();
    const { saltLength = 16 } = options;

    try {
      const mappings: Record<string, string> = {};
      const fieldsAnonymized: string[] = [];

      const anonymizedData = {
        managerId: this.generateAnonymousId('manager', saltLength),
        role: managerData.role, // Keep role for analysis
        department: this.anonymizeDepartmentName(
          managerData.department?.name || 'Unknown'
        ),
        tenure: this.calculateTenure(managerData.startDate),
        teamSize: managerData.directReports?.length || 0,
        teamComposition: this.anonymizeTeamComposition(managerData.directReports),
        managementStyle: this.inferManagementStyle(managerData),
      };

      fieldsAnonymized.push(
        'managerId',
        'department',
        'teamMemberIds',
        'personalInfo'
      );

      const processingTime = Date.now() - startTime;
      logger.info('Manager data anonymized', {
        teamSize: anonymizedData.teamSize,
        processingTime,
      });

      return {
        data: anonymizedData,
        mappings,
        metadata: {
          fieldsAnonymized,
          anonymizationMethod: 'hierarchical_anonymization',
          timestamp: Date.now(),
          preservedStructure: true,
        },
      };

    } catch (error) {
      logger.error('Manager data anonymization failed', { error });
      throw new Error('Failed to anonymize manager data');
    }
  }

  /**
   * Create differential privacy for numeric data
   */
  addDifferentialPrivacy(
    numericData: number[],
    epsilon: number = 0.1
  ): number[] {
    // Add Laplace noise for differential privacy
    return numericData.map(value => {
      const noise = this.generateLaplaceNoise(1 / epsilon);
      return Math.max(0, value + noise); // Ensure non-negative values
    });
  }

  /**
   * Validate anonymization quality
   */
  validateAnonymization(
    original: any,
    anonymized: AnonymizationResult
  ): {
    score: number;
    issues: string[];
    recommendations: string[];
  } {
    const issues: string[] = [];
    const recommendations: string[] = [];

    try {
      // Check for potential data leaks
      const originalStr = JSON.stringify(original).toLowerCase();
      const anonymizedStr = JSON.stringify(anonymized.data).toLowerCase();

      // Common PII patterns
      const piiPatterns = [
        /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/, // Email
        /\b\d{3}-?\d{2}-?\d{4}\b/, // SSN
        /\b\d{3}-?\d{3}-?\d{4}\b/, // Phone
        /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/, // Credit Card
      ];

      for (const pattern of piiPatterns) {
        if (pattern.test(anonymizedStr)) {
          issues.push(`Potential PII found: ${pattern.source}`);
          recommendations.push('Review PII masking patterns');
        }
      }

      // Check structure preservation
      if (typeof original !== typeof anonymized.data) {
        issues.push('Data structure not preserved');
        recommendations.push('Enable structure preservation option');
      }

      // Calculate anonymization score
      let score = 100;
      score -= issues.length * 20;
      score = Math.max(0, Math.min(100, score));

      return { score, issues, recommendations };

    } catch (error) {
      logger.error('Anonymization validation failed', { error });
      return {
        score: 0,
        issues: ['Validation failed'],
        recommendations: ['Review anonymization process'],
      };
    }
  }

  // Private helper methods

  private anonymizeObject(
    obj: any,
    mappings: Record<string, string>,
    fieldsAnonymized: string[],
    options: AnonymizationOptions
  ): any {
    if (typeof obj !== 'object' || obj === null) {
      return this.anonymizeValue(obj, mappings, options);
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.anonymizeObject(item, mappings, fieldsAnonymized, options));
    }

    const anonymized: any = {};
    for (const [key, value] of Object.entries(obj)) {
      if (this.shouldAnonymizeField(key)) {
        anonymized[key] = this.anonymizeValue(value, mappings, options);
        fieldsAnonymized.push(key);
      } else {
        anonymized[key] = this.anonymizeObject(value, mappings, fieldsAnonymized, options);
      }
    }

    return anonymized;
  }

  private anonymizeValue(value: any, mappings: Record<string, string>, options: AnonymizationOptions): any {
    if (typeof value === 'string') {
      return this.anonymizeString(value, mappings, options);
    }

    if (typeof value === 'number' && options.anonymizeNumbers) {
      return this.anonymizeNumber(value);
    }

    return value;
  }

  private anonymizeString(str: string, mappings: Record<string, string>, options: AnonymizationOptions): string {
    if (mappings[str]) {
      return mappings[str];
    }

    let anonymized: string;

    // Check if it's an email
    if (this.isEmail(str)) {
      anonymized = this.anonymizeEmail(str);
    }
    // Check if it's a phone number
    else if (this.isPhoneNumber(str)) {
      anonymized = this.anonymizePhoneNumber(str);
    }
    // General text anonymization
    else {
      anonymized = this.maskString(str, options.customMask || '*', options.preserveLength);
    }

    mappings[str] = anonymized;
    return anonymized;
  }

  private generateAnonymousId(prefix: string, saltLength: number): string {
    const salt = this.getSalt(prefix, saltLength);
    const hash = createHash('sha256').update(`${prefix}:${salt}`).digest('hex');
    return `${prefix}_${hash.substring(0, 8)}`;
  }

  private getSalt(key: string, length: number): string {
    if (!this.saltCache.has(key)) {
      this.saltCache.set(key, randomBytes(length).toString('hex'));
    }
    return this.saltCache.get(key)!;
  }

  private anonymizeDepartmentName(deptName: string): string {
    const departmentTypes = {
      'engineering': 'Tech',
      'human resources': 'People',
      'marketing': 'Growth',
      'sales': 'Revenue',
      'finance': 'Finance',
      'operations': 'Operations',
      'legal': 'Legal',
      'customer success': 'Customer',
    };

    const lowerName = deptName.toLowerCase();
    for (const [key, value] of Object.entries(departmentTypes)) {
      if (lowerName.includes(key)) {
        return value;
      }
    }

    return 'Other';
  }

  private maskPersonalIdentifiers(text: string, mappings: Record<string, string>): string {
    // Remove email addresses
    text = text.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[EMAIL]');

    // Remove phone numbers
    text = text.replace(/\b\d{3}-?\d{3}-?\d{4}\b/g, '[PHONE]');

    // Remove potential names (capitalized words that might be names)
    text = text.replace(/\b[A-Z][a-z]+\s[A-Z][a-z]+\b/g, '[NAME]');

    return text;
  }

  private anonymizeNamesInText(text: string, mappings: Record<string, string>): string {
    // Replace common name patterns with placeholders
    const namePattern = /\b[A-Z][a-z]{2,}\b/g;
    return text.replace(namePattern, (match) => {
      if (!mappings[match]) {
        mappings[match] = `[Person${Object.keys(mappings).length + 1}]`;
      }
      return mappings[match];
    });
  }

  private maskCompanyNames(text: string, mappings: Record<string, string>): string {
    // Common company suffixes
    const companyPattern = /\b\w+\s+(Inc|LLC|Corp|Corporation|Company|Ltd|Limited)\b/gi;
    return text.replace(companyPattern, '[COMPANY]');
  }

  private shouldAnonymizeField(fieldName: string): boolean {
    const sensitiveFields = [
      'email', 'name', 'firstName', 'lastName', 'phone', 'address',
      'ssn', 'employeeId', 'userId', 'id'
    ];
    return sensitiveFields.some(field =>
      fieldName.toLowerCase().includes(field.toLowerCase())
    );
  }

  private calculateTenure(startDate: string | Date | null): number | null {
    if (!startDate) return null;
    const start = new Date(startDate);
    const now = new Date();
    return Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 365.25));
  }

  private calculateDaysSince(date: string | Date | null): number | null {
    if (!date) return null;
    const then = new Date(date);
    const now = new Date();
    return Math.floor((now.getTime() - then.getTime()) / (1000 * 60 * 60 * 24));
  }

  private calculateAverageResponseTime(responses: any[]): number {
    if (responses.length === 0) return 0;
    const totalTime = responses.reduce((sum, r) => sum + (r.completionTime || 0), 0);
    return Math.round(totalTime / responses.length);
  }

  private getLastResponseDate(responses: any[]): string | null {
    if (responses.length === 0) return null;
    const lastResponse = responses.reduce((latest, current) => {
      return new Date(current.submittedAt) > new Date(latest.submittedAt) ? current : latest;
    });
    return lastResponse.submittedAt;
  }

  private calculateEngagementTrend(responses: any[]): 'improving' | 'stable' | 'declining' {
    // Simplified engagement trend calculation
    if (responses.length < 2) return 'stable';

    const recent = responses.slice(-Math.min(3, responses.length));
    const older = responses.slice(0, Math.min(3, responses.length));

    const recentAvg = this.getAverageEngagementScore(recent);
    const olderAvg = this.getAverageEngagementScore(older);

    if (recentAvg > olderAvg * 1.1) return 'improving';
    if (recentAvg < olderAvg * 0.9) return 'declining';
    return 'stable';
  }

  private getAverageEngagementScore(responses: any[]): number {
    // Simplified engagement score calculation based on response data
    let totalScore = 0;
    let count = 0;

    responses.forEach(response => {
      if (response.responseData) {
        Object.values(response.responseData).forEach(value => {
          if (typeof value === 'number' && value >= 1 && value <= 5) {
            totalScore += value;
            count++;
          }
        });
      }
    });

    return count > 0 ? totalScore / count : 3; // Default neutral score
  }

  private anonymizeTeamComposition(directReports: any[]): any {
    if (!directReports) return {};

    const composition = {
      size: directReports.length,
      roles: {} as Record<string, number>,
      tenureDistribution: {
        new: 0,    // < 1 year
        mid: 0,    // 1-3 years
        senior: 0, // > 3 years
      },
    };

    directReports.forEach(report => {
      // Count roles
      composition.roles[report.role] = (composition.roles[report.role] || 0) + 1;

      // Calculate tenure distribution
      const tenure = this.calculateTenure(report.startDate);
      if (tenure === null) return;

      if (tenure < 1) composition.tenureDistribution.new++;
      else if (tenure <= 3) composition.tenureDistribution.mid++;
      else composition.tenureDistribution.senior++;
    });

    return composition;
  }

  private inferManagementStyle(managerData: any): string {
    // Simplified management style inference based on available data
    const teamSize = managerData.directReports?.length || 0;

    if (teamSize === 0) return 'individual_contributor';
    if (teamSize <= 5) return 'hands_on';
    if (teamSize <= 15) return 'team_leader';
    return 'executive';
  }

  private generateLaplaceNoise(scale: number): number {
    const u1 = Math.random();
    const u2 = Math.random();

    if (u1 <= 0.5) {
      return scale * Math.log(2 * u1);
    } else {
      return -scale * Math.log(2 * (1 - u1));
    }
  }

  private isEmail(str: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str);
  }

  private isPhoneNumber(str: string): boolean {
    return /^\+?[\d\s\-\(\)]{10,}$/.test(str);
  }

  private anonymizeEmail(email: string): string {
    const [local, domain] = email.split('@');
    const maskedLocal = local.charAt(0) + '*'.repeat(Math.max(0, local.length - 2)) + local.charAt(local.length - 1);
    return `${maskedLocal}@[DOMAIN]`;
  }

  private anonymizePhoneNumber(phone: string): string {
    return phone.replace(/\d/g, 'X');
  }

  private anonymizeNumber(num: number): number {
    // Add small random noise to numbers while preserving relative magnitudes
    const noise = (Math.random() - 0.5) * 0.1 * num;
    return Math.round(num + noise);
  }

  private maskString(str: string, maskChar: string = '*', preserveLength: boolean = true): string {
    if (str.length <= 2) return str;

    if (preserveLength) {
      return str.charAt(0) + maskChar.repeat(str.length - 2) + str.charAt(str.length - 1);
    } else {
      return maskChar.repeat(Math.min(str.length, 5));
    }
  }

  /**
   * Clear cached salts and mappings
   */
  clearCache(): void {
    this.saltCache.clear();
    this.anonymizationMappings.clear();
    logger.info('Data anonymization cache cleared');
  }
}

export const dataAnonymizer = DataAnonymizer.getInstance();
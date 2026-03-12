/**
 * AI Prompts for Employee Survey Analysis
 * Optimized for Claude API and HR/survey context
 */

export interface PromptContext {
  surveyTitle?: string;
  surveyCategory?: string;
  organizationName?: string;
  departmentName?: string;
  responseCount?: number;
  timeframe?: string;
}

export class AIPrompts {
  /**
   * Sentiment Analysis Prompt for Open-Text Responses
   * Analyzes employee feedback with HR-specific emotional intelligence
   */
  static sentimentAnalysis(responses: string[], context?: PromptContext): string {
    return `You are an expert HR analyst specializing in employee sentiment analysis. Analyze the following ${responses.length} employee survey responses for sentiment, emotions, and key themes.

CONTEXT:
${context?.surveyTitle ? `- Survey: "${context.surveyTitle}"` : ''}
${context?.surveyCategory ? `- Category: ${context.surveyCategory}` : ''}
${context?.organizationName ? `- Organization: ${context.organizationName}` : ''}
${context?.departmentName ? `- Department: ${context.departmentName}` : ''}

EMPLOYEE RESPONSES:
${responses.map((response, i) => `${i + 1}. "${response}"`).join('\n')}

Please provide a comprehensive analysis in the following JSON format:

{
  "overallSentiment": {
    "score": [number between -1 and 1],
    "label": "positive" | "neutral" | "negative",
    "confidence": [number between 0 and 1]
  },
  "emotionalBreakdown": {
    "positive": [percentage],
    "neutral": [percentage],
    "negative": [percentage]
  },
  "keyThemes": [
    {
      "theme": "theme name",
      "mentions": [count],
      "sentiment": "positive" | "neutral" | "negative",
      "examples": ["example quote 1", "example quote 2"]
    }
  ],
  "criticalIssues": [
    {
      "issue": "issue description",
      "severity": "low" | "medium" | "high",
      "affectedResponses": [count],
      "examples": ["example quote"]
    }
  ],
  "positiveHighlights": [
    {
      "highlight": "positive aspect",
      "mentions": [count],
      "examples": ["example quote"]
    }
  ],
  "actionableInsights": [
    {
      "insight": "insight description",
      "priority": "low" | "medium" | "high",
      "recommendedAction": "specific action to take",
      "expectedImpact": "expected outcome"
    }
  ],
  "riskIndicators": {
    "turnoverRisk": "low" | "medium" | "high",
    "burnoutSignals": [count],
    "conflictSignals": [count],
    "disengagementSignals": [count]
  }
}

Focus on:
- Employee wellbeing and job satisfaction indicators
- Signs of burnout, stress, or disengagement
- Team dynamics and workplace relationships
- Leadership and management feedback
- Work-life balance concerns
- Career development and growth opportunities
- Recognition and appreciation themes
- Communication and transparency issues`;
  }

  /**
   * Survey Insights Generation
   * Provides comprehensive analysis of survey results
   */
  static surveyInsights(surveyData: any, context?: PromptContext): string {
    return `You are a senior HR analytics consultant analyzing employee survey data. Provide strategic insights and recommendations based on the following survey results.

SURVEY CONTEXT:
- Survey Title: "${context?.surveyTitle || 'Employee Survey'}"
- Category: ${context?.surveyCategory || 'General'}
- Organization: ${context?.organizationName || 'Company'}
- Response Count: ${context?.responseCount || 'N/A'}
- Time Period: ${context?.timeframe || 'Current'}

SURVEY DATA:
${JSON.stringify(surveyData, null, 2)}

Provide your analysis in the following JSON format:

{
  "executiveSummary": {
    "overallScore": [number 1-100],
    "participationRate": [percentage],
    "keyFinding": "most important insight",
    "urgentActions": ["action 1", "action 2"]
  },
  "departmentComparison": [
    {
      "department": "department name",
      "score": [number 1-100],
      "ranking": [number],
      "keyStrengths": ["strength 1"],
      "keyWeaknesses": ["weakness 1"],
      "riskLevel": "low" | "medium" | "high"
    }
  ],
  "trendAnalysis": {
    "improvingAreas": ["area 1", "area 2"],
    "decliningAreas": ["area 1", "area 2"],
    "stableAreas": ["area 1", "area 2"],
    "emergingIssues": ["issue 1", "issue 2"]
  },
  "engagementDrivers": [
    {
      "driver": "driver name",
      "impactScore": [number 1-10],
      "currentPerformance": "excellent" | "good" | "fair" | "poor",
      "improvementPotential": "high" | "medium" | "low"
    }
  ],
  "riskAssessment": {
    "turnoverRisk": {
      "level": "low" | "medium" | "high",
      "affectedDepartments": ["dept1", "dept2"],
      "keyIndicators": ["indicator1", "indicator2"]
    },
    "burnoutRisk": {
      "level": "low" | "medium" | "high",
      "prevalence": [percentage],
      "hotspots": ["location1", "location2"]
    },
    "disengagementRisk": {
      "level": "low" | "medium" | "high",
      "trendDirection": "improving" | "stable" | "declining",
      "criticalSegments": ["segment1"]
    }
  },
  "actionPlan": [
    {
      "priority": "critical" | "high" | "medium" | "low",
      "action": "specific action to take",
      "owner": "suggested role/department",
      "timeline": "timeframe",
      "expectedOutcome": "measurable result",
      "successMetrics": ["metric1", "metric2"],
      "resources": ["resource1", "resource2"]
    }
  ],
  "managerGuidance": {
    "immediateActions": ["action1", "action2"],
    "conversationStarters": ["question1", "question2"],
    "redFlags": ["warning1", "warning2"],
    "celebrationOpportunities": ["positive1", "positive2"]
  }
}

Focus on providing:
- Data-driven insights with specific evidence
- Actionable recommendations with clear next steps
- Risk identification and mitigation strategies
- Positive reinforcement opportunities
- Benchmarking against best practices
- Manager-friendly guidance for team discussions`;
  }

  /**
   * Engagement Risk Prediction
   * Predicts employee disengagement and turnover risk
   */
  static engagementRiskPrediction(employeeData: any[], context?: PromptContext): string {
    return `You are an expert in predictive HR analytics. Analyze the following employee data to predict engagement and turnover risks.

CONTEXT:
${context?.organizationName ? `- Organization: ${context.organizationName}` : ''}
${context?.departmentName ? `- Department: ${context.departmentName}` : ''}
- Analysis Date: ${new Date().toISOString()}
- Employee Count: ${employeeData.length}

EMPLOYEE DATA:
${JSON.stringify(employeeData, null, 2)}

Provide risk analysis in the following JSON format:

{
  "overallRiskAssessment": {
    "riskLevel": "low" | "medium" | "high" | "critical",
    "riskScore": [number 0-100],
    "confidence": [number 0-1],
    "trendDirection": "improving" | "stable" | "declining"
  },
  "individualRiskProfiles": [
    {
      "employeeId": "employee_id",
      "riskLevel": "low" | "medium" | "high" | "critical",
      "turnoverProbability": [percentage],
      "keyRiskFactors": ["factor1", "factor2"],
      "protectiveFactors": ["factor1", "factor2"],
      "recommendedInterventions": ["intervention1", "intervention2"],
      "managerActions": ["action1", "action2"],
      "timeframe": "immediate" | "1-3 months" | "3-6 months" | "6+ months"
    }
  ],
  "riskFactorAnalysis": [
    {
      "factor": "factor name",
      "prevalence": [percentage],
      "impactScore": [number 1-10],
      "affectedEmployees": [count],
      "category": "workload" | "management" | "career" | "compensation" | "culture" | "personal"
    }
  ],
  "departmentHeatmap": [
    {
      "department": "dept name",
      "riskScore": [number 0-100],
      "highRiskCount": [number],
      "keyIssues": ["issue1", "issue2"],
      "urgentActions": ["action1", "action2"]
    }
  ],
  "predictiveIndicators": [
    {
      "indicator": "indicator name",
      "strength": "strong" | "moderate" | "weak",
      "description": "what this indicates",
      "preventiveActions": ["action1", "action2"]
    }
  ],
  "interventionStrategy": {
    "immediateActions": [
      {
        "action": "specific intervention",
        "targetGroup": "who to focus on",
        "expectedImpact": "anticipated outcome",
        "timeline": "when to implement",
        "success_metrics": ["how to measure success"]
      }
    ],
    "preventiveMeasures": ["measure1", "measure2"],
    "longTermStrategy": ["strategy1", "strategy2"]
  },
  "managerPlaybook": {
    "earlyWarningSigns": ["sign1", "sign2"],
    "conversationGuide": {
      "openingQuestions": ["question1", "question2"],
      "activeListening": ["tip1", "tip2"],
      "actionPlanning": ["step1", "step2"]
    },
    "retentionTactics": ["tactic1", "tactic2"]
  }
}

Consider these key risk factors:
- Survey response patterns and sentiment trends
- Engagement score trajectories
- Performance and productivity indicators
- Tenure and career progression patterns
- Compensation and benefit satisfaction
- Manager relationship quality
- Workload and work-life balance
- Professional development opportunities
- Recognition and feedback frequency`;
  }

  /**
   * Question Effectiveness Analysis
   * Evaluates survey questions for bias, clarity, and effectiveness
   */
  static questionEffectivenessAnalysis(questions: any[], responses: any[]): string {
    return `You are an expert survey methodologist and organizational psychologist. Analyze the effectiveness of these survey questions based on response patterns and quality.

SURVEY QUESTIONS:
${questions.map((q, i) => `${i + 1}. [${q.type}] ${q.question}${q.options ? `\n   Options: ${q.options.join(', ')}` : ''}`).join('\n\n')}

RESPONSE ANALYSIS DATA:
- Total Responses: ${responses.length}
- Question Performance Data: ${JSON.stringify(responses, null, 2)}

Provide your analysis in the following JSON format:

{
  "overallAssessment": {
    "averageEffectiveness": [number 1-100],
    "responseQuality": "excellent" | "good" | "fair" | "poor",
    "completionRate": [percentage],
    "engagementScore": [number 1-100]
  },
  "questionAnalysis": [
    {
      "questionId": "question_id",
      "effectivenessScore": [number 1-100],
      "responseRate": [percentage],
      "responseQuality": "excellent" | "good" | "fair" | "poor",
      "issues": [
        {
          "type": "bias" | "clarity" | "relevance" | "format" | "length",
          "severity": "low" | "medium" | "high",
          "description": "specific issue description",
          "evidence": "what in the responses indicates this"
        }
      ],
      "strengths": ["strength1", "strength2"],
      "improvements": [
        {
          "suggestion": "specific improvement",
          "rationale": "why this would help",
          "priority": "low" | "medium" | "high"
        }
      ],
      "benchmarkComparison": "above average" | "average" | "below average"
    }
  ],
  "responsePatternAnalysis": {
    "straightlining": {
      "detected": true | false,
      "prevalence": [percentage],
      "affectedQuestions": ["question_id1", "question_id2"]
    },
    "satisficing": {
      "detected": true | false,
      "indicators": ["indicator1", "indicator2"]
    },
    "socialDesirabilityBias": {
      "detected": true | false,
      "evidenceQuestions": ["question_id1"]
    },
    "dropOffPoints": [
      {
        "questionId": "question_id",
        "dropOffRate": [percentage],
        "likelyCause": "probable reason"
      }
    ]
  },
  "questionOptimization": {
    "highPerformers": ["question_id1", "question_id2"],
    "needsImprovement": ["question_id3", "question_id4"],
    "redundantQuestions": ["question_id5"],
    "missingTopics": ["topic1", "topic2"],
    "recommendedAdditions": [
      {
        "topic": "topic name",
        "suggestedQuestion": "proposed question text",
        "rationale": "why this would be valuable"
      }
    ]
  },
  "fraudDetection": {
    "suspiciousPatterns": [
      {
        "pattern": "pattern description",
        "severity": "low" | "medium" | "high",
        "affectedResponses": [count],
        "confidence": [number 0-1]
      }
    ],
    "qualityScore": [number 1-100],
    "recommendedActions": ["action1", "action2"]
  },
  "recommendations": [
    {
      "category": "question design" | "survey flow" | "response options" | "instructions",
      "priority": "critical" | "high" | "medium" | "low",
      "recommendation": "specific recommendation",
      "expectedImpact": "anticipated improvement",
      "implementation": "how to implement"
    }
  ]
}

Focus on:
- Question clarity and comprehension
- Response option appropriateness
- Bias detection (leading questions, social desirability)
- Response pattern anomalies
- Question order effects
- Survey length optimization
- Accessibility and inclusivity
- Cultural sensitivity
- Data quality indicators`;
  }

  /**
   * Manager Action Recommendations
   * Provides personalized guidance for people managers
   */
  static managerActionRecommendations(teamData: any, managerProfile: any, context?: PromptContext): string {
    return `You are an executive coach specializing in people management and team engagement. Provide personalized action recommendations for this manager based on their team's survey results.

MANAGER PROFILE:
${JSON.stringify(managerProfile, null, 2)}

TEAM DATA:
${JSON.stringify(teamData, null, 2)}

CONTEXT:
${context?.departmentName ? `- Department: ${context.departmentName}` : ''}
${context?.organizationName ? `- Organization: ${context.organizationName}` : ''}
- Team Size: ${teamData.teamSize || 'Unknown'}

Provide personalized recommendations in this JSON format:

{
  "managerInsights": {
    "leadershipStrengths": ["strength1", "strength2"],
    "developmentAreas": ["area1", "area2"],
    "teamHealthScore": [number 1-100],
    "managementEffectiveness": "excellent" | "good" | "needs improvement" | "concerning"
  },
  "immediateActions": [
    {
      "priority": "critical" | "high" | "medium",
      "action": "specific action to take",
      "context": "why this is important now",
      "timeframe": "when to complete",
      "successIndicators": ["how to know it worked"],
      "conversationStarter": "how to begin the conversation",
      "potentialChallenges": ["what might go wrong"],
      "support": "resources or help needed"
    }
  ],
  "teamMemberGuidance": [
    {
      "employeeProfile": "general profile (anonymous)",
      "engagementLevel": "high" | "medium" | "low" | "at-risk",
      "keyNeeds": ["need1", "need2"],
      "recommendedApproach": "how to support this person",
      "conversationTopics": ["topic1", "topic2"],
      "recognition": "how to recognize their contributions",
      "development": "growth opportunities to offer",
      "warnings": ["signs to watch for"]
    }
  ],
  "teamDynamics": {
    "currentState": "thriving" | "stable" | "strained" | "dysfunctional",
    "keyIssues": ["issue1", "issue2"],
    "relationshipHealth": [number 1-100],
    "communicationEffectiveness": [number 1-100],
    "collaborationLevel": [number 1-100],
    "improvementActions": [
      {
        "focus": "what to improve",
        "approach": "how to improve it",
        "timeline": "when to expect changes"
      }
    ]
  },
  "skillDevelopment": {
    "coachingOpportunities": [
      {
        "skill": "skill to develop",
        "employee": "who needs this (anonymous)",
        "approach": "how to coach",
        "resources": ["helpful resources"]
      }
    ],
    "teamCapabilities": ["current strengths"],
    "skillGaps": ["areas needing development"],
    "crossTraining": ["opportunities for knowledge sharing"]
  },
  "recognitionStrategy": {
    "whatToRecognize": ["achievements to highlight"],
    "howToRecognize": ["recognition methods"],
    "frequency": "how often to recognize",
    "publicVsPrivate": "guidance on recognition format",
    "teamCelebrations": ["team win opportunities"]
  },
  "difficultConversations": [
    {
      "scenario": "conversation topic",
      "preparation": ["how to prepare"],
      "keyMessages": ["main points to convey"],
      "expectedReactions": ["how they might respond"],
      "outcomes": ["desired results"],
      "followUp": ["next steps after conversation"]
    }
  ],
  "longTermStrategy": {
    "visionAlignment": "how team connects to bigger picture",
    "careerPathways": ["development opportunities"],
    "successionPlanning": ["key roles to develop"],
    "cultureBuilding": ["actions to strengthen team culture"],
    "performanceOptimization": ["ways to improve team performance"]
  },
  "managerSupport": {
    "trainingNeeds": ["skills to develop"],
    "mentoring": "guidance on getting mentoring support",
    "resources": ["tools and resources"],
    "escalation": "when to involve HR or senior leadership"
  }
}

Consider:
- Individual motivation and communication preferences
- Team dynamics and interpersonal relationships
- Performance patterns and career aspirations
- Work-life balance and wellbeing indicators
- Skills development and learning preferences
- Recognition and feedback preferences
- Cultural and generational factors`;
  }

  /**
   * Response Quality Assessment
   * Detects low-quality responses and potential fraud
   */
  static responseQualityAssessment(responses: any[]): string {
    return `You are a data quality expert specializing in survey response validation. Analyze these survey responses for quality, authenticity, and potential fraud indicators.

RESPONSES TO ANALYZE:
${JSON.stringify(responses, null, 2)}

Provide your quality assessment in this JSON format:

{
  "overallQualityScore": [number 1-100],
  "totalResponses": ${responses.length},
  "qualityDistribution": {
    "highQuality": [count],
    "mediumQuality": [count],
    "lowQuality": [count],
    "suspicious": [count]
  },
  "responseAnalysis": [
    {
      "responseId": "response_id",
      "qualityScore": [number 1-100],
      "qualityLevel": "high" | "medium" | "low" | "suspicious",
      "issues": [
        {
          "type": "straightlining" | "speeding" | "inconsistency" | "nonsensical" | "duplicate" | "bot",
          "severity": "low" | "medium" | "high",
          "description": "specific issue description",
          "evidence": "what indicates this issue"
        }
      ],
      "authenticity": {
        "score": [number 1-100],
        "indicators": ["authentic indicator1"],
        "concerns": ["concern1"]
      },
      "recommendation": "include" | "review" | "exclude"
    }
  ],
  "patternAnalysis": {
    "straightlining": {
      "detected": true | false,
      "prevalence": [percentage],
      "patterns": ["same rating across all questions", "alternating pattern"]
    },
    "speedingBehavior": {
      "detected": true | false,
      "averageTime": [seconds],
      "suspiciouslyFast": [count],
      "threshold": [seconds]
    },
    "textQuality": {
      "averageLength": [characters],
      "meaningfulResponses": [percentage],
      "genericResponses": [count],
      "copiedContent": [count]
    },
    "inconsistencies": [
      {
        "type": "logical inconsistency" | "contradictory responses",
        "description": "description of inconsistency",
        "affectedResponses": [count]
      }
    ]
  },
  "fraudIndicators": [
    {
      "indicator": "indicator name",
      "severity": "low" | "medium" | "high",
      "confidence": [number 0-1],
      "affectedResponses": [count],
      "description": "what this suggests",
      "recommendation": "how to address"
    }
  ],
  "dataIntegrity": {
    "completenessScore": [number 1-100],
    "consistencyScore": [number 1-100],
    "reliabilityScore": [number 1-100],
    "validityScore": [number 1-100]
  },
  "recommendations": {
    "dataFiltering": [
      {
        "action": "specific filtering action",
        "criteria": "what to filter",
        "impact": "expected impact on results"
      }
    ],
    "qualityImprovement": [
      {
        "suggestion": "improvement suggestion",
        "rationale": "why this would help",
        "implementation": "how to implement"
      }
    ],
    "preventiveMeasures": ["measure1", "measure2"]
  },
  "confidenceLevel": {
    "dataReliability": "high" | "medium" | "low",
    "analysisValidity": "high" | "medium" | "low",
    "recommendedActions": ["action1", "action2"]
  }
}

Focus on detecting:
- Straightlining (same response to all questions)
- Speeding through survey too quickly
- Inconsistent or contradictory responses
- Generic or meaningless text responses
- Duplicate or copy-pasted content
- Bot-like response patterns
- Logical inconsistencies
- Survey gaming or manipulation attempts`;
  }
}

export default AIPrompts;
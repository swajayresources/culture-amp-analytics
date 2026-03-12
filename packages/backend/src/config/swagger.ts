import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import { config } from './environment';

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Culture Amp Analytics Dashboard API',
      version: '1.0.0',
      description: 'A comprehensive employee survey analytics platform API',
      contact: {
        name: 'API Support',
        email: 'support@cultureamp-analytics.com',
      },
    },
    servers: [
      {
        url: config.NODE_ENV === 'production' ? 'https://api.cultureamp-analytics.com' : `http://localhost:${config.PORT}`,
        description: config.NODE_ENV === 'production' ? 'Production server' : 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'object',
              properties: {
                code: {
                  type: 'string',
                  example: 'VALIDATION_ERROR',
                },
                message: {
                  type: 'string',
                  example: 'The request data is invalid',
                },
                timestamp: {
                  type: 'string',
                  format: 'date-time',
                },
                path: {
                  type: 'string',
                  example: '/api/surveys',
                },
                method: {
                  type: 'string',
                  example: 'POST',
                },
              },
            },
          },
        },
        Pagination: {
          type: 'object',
          properties: {
            page: {
              type: 'integer',
              minimum: 1,
            },
            limit: {
              type: 'integer',
              minimum: 1,
              maximum: 100,
            },
            total: {
              type: 'integer',
              minimum: 0,
            },
            pages: {
              type: 'integer',
              minimum: 0,
            },
            hasNext: {
              type: 'boolean',
            },
            hasPrev: {
              type: 'boolean',
            },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            email: {
              type: 'string',
              format: 'email',
            },
            firstName: {
              type: 'string',
            },
            lastName: {
              type: 'string',
            },
            role: {
              type: 'string',
              enum: ['SUPER_ADMIN', 'ORG_ADMIN', 'HR_ADMIN', 'MANAGER', 'EMPLOYEE', 'READONLY'],
            },
            jobTitle: {
              type: 'string',
              nullable: true,
            },
            employeeId: {
              type: 'string',
              nullable: true,
            },
            isActive: {
              type: 'boolean',
            },
          },
        },
        Organization: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            name: {
              type: 'string',
            },
            domain: {
              type: 'string',
            },
            industry: {
              type: 'string',
              nullable: true,
            },
            size: {
              type: 'string',
              enum: ['STARTUP', 'SMALL', 'MEDIUM', 'LARGE', 'ENTERPRISE'],
              nullable: true,
            },
            subscriptionTier: {
              type: 'string',
              enum: ['BASIC', 'PROFESSIONAL', 'ENTERPRISE'],
            },
          },
        },
        Survey: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            title: {
              type: 'string',
            },
            description: {
              type: 'string',
              nullable: true,
            },
            category: {
              type: 'string',
              enum: ['ENGAGEMENT', 'CULTURE', 'ONBOARDING', 'EXIT', 'PERFORMANCE', 'WELLBEING', 'DIVERSITY_INCLUSION', 'FEEDBACK_360', 'PULSE', 'CUSTOM'],
            },
            status: {
              type: 'string',
              enum: ['DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'CLOSED', 'ARCHIVED'],
            },
            isAnonymous: {
              type: 'boolean',
            },
            allowMultiple: {
              type: 'boolean',
            },
            launchDate: {
              type: 'string',
              format: 'date-time',
              nullable: true,
            },
            closeDate: {
              type: 'string',
              format: 'date-time',
              nullable: true,
            },
            questionSchema: {
              type: 'object',
              description: 'Survey.js compatible question schema',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        SurveyResponse: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            responseData: {
              type: 'object',
              description: 'Survey response data matching the question schema',
            },
            status: {
              type: 'string',
              enum: ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'SUBMITTED', 'EXPIRED'],
            },
            submittedAt: {
              type: 'string',
              format: 'date-time',
              nullable: true,
            },
            completionTime: {
              type: 'integer',
              description: 'Time taken to complete in seconds',
              nullable: true,
            },
            isPartial: {
              type: 'boolean',
            },
          },
        },
        AIInsight: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            insightType: {
              type: 'string',
              enum: ['ENGAGEMENT_TREND', 'SENTIMENT_ANALYSIS', 'RESPONSE_PATTERN', 'DEMOGRAPHIC_INSIGHT', 'ANOMALY_DETECTION', 'CORRELATION_ANALYSIS', 'PREDICTIVE_INSIGHT'],
            },
            title: {
              type: 'string',
            },
            description: {
              type: 'string',
            },
            confidence: {
              type: 'number',
              minimum: 0,
              maximum: 1,
            },
            priority: {
              type: 'string',
              enum: ['LOW', 'MEDIUM', 'HIGH'],
            },
            actionable: {
              type: 'boolean',
            },
            recommendedActions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  action: { type: 'string' },
                  effort: { type: 'string', enum: ['low', 'medium', 'high'] },
                  impact: { type: 'string', enum: ['low', 'medium', 'high'] },
                },
              },
            },
            isReviewed: {
              type: 'boolean',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
    tags: [
      {
        name: 'Authentication',
        description: 'User authentication and authorization',
      },
      {
        name: 'Users',
        description: 'User management operations',
      },
      {
        name: 'Organizations',
        description: 'Organization and department management',
      },
      {
        name: 'Surveys',
        description: 'Survey creation and management',
      },
      {
        name: 'Analytics',
        description: 'Survey analytics and reporting',
      },
      {
        name: 'AI Insights',
        description: 'AI-powered survey insights',
      },
    ],
  },
  apis: [
    './src/routes/*.ts',
    './src/middleware/*.ts',
  ],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

export function setupSwagger(app: Express): void {
  if (config.ENABLE_SWAGGER_UI) {
    // Swagger UI
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
      explorer: true,
      customSiteTitle: 'Culture Amp Analytics API',
      customfavIcon: '/favicon.ico',
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        showCommonExtensions: true,
      },
    }));

    // Raw JSON spec
    app.get('/api-docs.json', (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.send(swaggerSpec);
    });

    console.log(`📚 API Documentation available at http://localhost:${config.PORT}/api-docs`);
  }
}
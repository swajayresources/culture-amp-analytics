import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Clear existing data (be careful in production!)
  console.log('🗑️ Clearing existing data...');
  await prisma.aIInsight.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.dataRetentionPolicy.deleteMany();
  await prisma.analyticsCache.deleteMany();
  await prisma.surveyAnalytics.deleteMany();
  await prisma.surveyReminder.deleteMany();
  await prisma.surveyResponse.deleteMany();
  await prisma.surveyTarget.deleteMany();
  await prisma.survey.deleteMany();
  await prisma.surveyTemplate.deleteMany();
  await prisma.userSession.deleteMany();
  await prisma.user.deleteMany();
  await prisma.department.deleteMany();
  await prisma.organization.deleteMany();

  // Create Organizations
  const techCorp = await prisma.organization.create({
    data: {
      name: 'TechCorp Solutions',
      domain: 'techcorp.com',
      industry: 'Technology',
      size: 'LARGE',
      country: 'US',
      timezone: 'America/New_York',
      subscriptionTier: 'ENTERPRISE',
      settings: {
        allowAnonymousFeedback: true,
        defaultSurveyReminders: 3,
        dataRetentionDays: 2555, // 7 years
      },
    },
  });

  const innovateInc = await prisma.organization.create({
    data: {
      name: 'Innovate Inc',
      domain: 'innovate.inc',
      industry: 'Consulting',
      size: 'MEDIUM',
      country: 'AU',
      timezone: 'Australia/Sydney',
      subscriptionTier: 'PROFESSIONAL',
    },
  });

  // Create Departments (Hierarchical structure)
  const engineering = await prisma.department.create({
    data: {
      organizationId: techCorp.id,
      name: 'Engineering',
      description: 'Software development and engineering teams',
      level: 0,
      path: '/engineering',
    },
  });

  const frontendTeam = await prisma.department.create({
    data: {
      organizationId: techCorp.id,
      parentId: engineering.id,
      name: 'Frontend Team',
      description: 'React and TypeScript developers',
      level: 1,
      path: '/engineering/frontend',
    },
  });

  const backendTeam = await prisma.department.create({
    data: {
      organizationId: techCorp.id,
      parentId: engineering.id,
      name: 'Backend Team',
      description: 'Node.js and database specialists',
      level: 1,
      path: '/engineering/backend',
    },
  });

  const hr = await prisma.department.create({
    data: {
      organizationId: techCorp.id,
      name: 'Human Resources',
      description: 'People operations and talent management',
      level: 0,
      path: '/hr',
    },
  });

  const marketing = await prisma.department.create({
    data: {
      organizationId: techCorp.id,
      name: 'Marketing',
      description: 'Brand, digital marketing, and growth',
      level: 0,
      path: '/marketing',
    },
  });

  // Create Users
  const passwordHash = await bcrypt.hash('password123', 12);

  const adminUser = await prisma.user.create({
    data: {
      organizationId: techCorp.id,
      email: 'admin@techcorp.com',
      firstName: 'Sarah',
      lastName: 'Johnson',
      role: 'ORG_ADMIN',
      jobTitle: 'Head of People Operations',
      departmentId: hr.id,
      employeeId: 'TC001',
      passwordHash,
      emailVerifiedAt: new Date(),
      startDate: new Date('2020-01-15'),
    },
  });

  const hrManager = await prisma.user.create({
    data: {
      organizationId: techCorp.id,
      email: 'hr.manager@techcorp.com',
      firstName: 'Michael',
      lastName: 'Chen',
      role: 'HR_ADMIN',
      jobTitle: 'HR Manager',
      departmentId: hr.id,
      managerId: adminUser.id,
      employeeId: 'TC002',
      passwordHash,
      emailVerifiedAt: new Date(),
      startDate: new Date('2021-03-10'),
    },
  });

  const engManager = await prisma.user.create({
    data: {
      organizationId: techCorp.id,
      email: 'eng.manager@techcorp.com',
      firstName: 'Emily',
      lastName: 'Rodriguez',
      role: 'MANAGER',
      jobTitle: 'Engineering Manager',
      departmentId: engineering.id,
      employeeId: 'TC003',
      passwordHash,
      emailVerifiedAt: new Date(),
      startDate: new Date('2020-08-01'),
    },
  });

  const frontendDev1 = await prisma.user.create({
    data: {
      organizationId: techCorp.id,
      email: 'alice@techcorp.com',
      firstName: 'Alice',
      lastName: 'Smith',
      role: 'EMPLOYEE',
      jobTitle: 'Senior Frontend Developer',
      departmentId: frontendTeam.id,
      managerId: engManager.id,
      employeeId: 'TC004',
      passwordHash,
      emailVerifiedAt: new Date(),
      startDate: new Date('2021-06-15'),
    },
  });

  const frontendDev2 = await prisma.user.create({
    data: {
      organizationId: techCorp.id,
      email: 'bob@techcorp.com',
      firstName: 'Bob',
      lastName: 'Wilson',
      role: 'EMPLOYEE',
      jobTitle: 'Frontend Developer',
      departmentId: frontendTeam.id,
      managerId: engManager.id,
      employeeId: 'TC005',
      passwordHash,
      emailVerifiedAt: new Date(),
      startDate: new Date('2022-01-10'),
    },
  });

  const backendDev1 = await prisma.user.create({
    data: {
      organizationId: techCorp.id,
      email: 'charlie@techcorp.com',
      firstName: 'Charlie',
      lastName: 'Brown',
      role: 'EMPLOYEE',
      jobTitle: 'Senior Backend Developer',
      departmentId: backendTeam.id,
      managerId: engManager.id,
      employeeId: 'TC006',
      passwordHash,
      emailVerifiedAt: new Date(),
      startDate: new Date('2020-11-20'),
    },
  });

  const backendDev2 = await prisma.user.create({
    data: {
      organizationId: techCorp.id,
      email: 'diana@techcorp.com',
      firstName: 'Diana',
      lastName: 'Lee',
      role: 'EMPLOYEE',
      jobTitle: 'Backend Developer',
      departmentId: backendTeam.id,
      managerId: engManager.id,
      employeeId: 'TC007',
      passwordHash,
      emailVerifiedAt: new Date(),
      startDate: new Date('2022-05-01'),
    },
  });

  const marketingManager = await prisma.user.create({
    data: {
      organizationId: techCorp.id,
      email: 'marketing@techcorp.com',
      firstName: 'David',
      lastName: 'Kim',
      role: 'MANAGER',
      jobTitle: 'Marketing Director',
      departmentId: marketing.id,
      employeeId: 'TC008',
      passwordHash,
      emailVerifiedAt: new Date(),
      startDate: new Date('2021-09-15'),
    },
  });

  // Create Survey Templates
  const engagementTemplate = await prisma.surveyTemplate.create({
    data: {
      organizationId: techCorp.id,
      name: 'Employee Engagement Survey',
      description: 'Comprehensive employee engagement and satisfaction survey',
      category: 'ENGAGEMENT',
      questionSchema: {
        title: 'Employee Engagement Survey 2024',
        description: 'Help us understand your experience at TechCorp',
        pages: [
          {
            name: 'engagement',
            elements: [
              {
                type: 'rating',
                name: 'job_satisfaction',
                title: 'How satisfied are you with your current job?',
                rateMin: 1,
                rateMax: 5,
                rateStep: 1,
                minRateDescription: 'Very Dissatisfied',
                maxRateDescription: 'Very Satisfied',
                isRequired: true,
              },
              {
                type: 'rating',
                name: 'work_life_balance',
                title: 'How would you rate your work-life balance?',
                rateMin: 1,
                rateMax: 5,
                rateStep: 1,
                minRateDescription: 'Very Poor',
                maxRateDescription: 'Excellent',
                isRequired: true,
              },
              {
                type: 'radiogroup',
                name: 'recommend_company',
                title: 'Would you recommend TechCorp as a great place to work?',
                choices: [
                  { value: 'definitely', text: 'Definitely' },
                  { value: 'probably', text: 'Probably' },
                  { value: 'maybe', text: 'Maybe' },
                  { value: 'probably_not', text: 'Probably Not' },
                  { value: 'definitely_not', text: 'Definitely Not' },
                ],
                isRequired: true,
              },
              {
                type: 'comment',
                name: 'feedback',
                title: 'What could we do to improve your experience at TechCorp?',
                rows: 4,
              },
            ],
          },
          {
            name: 'career',
            elements: [
              {
                type: 'rating',
                name: 'career_development',
                title: 'How satisfied are you with career development opportunities?',
                rateMin: 1,
                rateMax: 5,
                rateStep: 1,
                isRequired: true,
              },
              {
                type: 'checkbox',
                name: 'development_interests',
                title: 'What types of professional development are you most interested in?',
                choices: [
                  { value: 'technical_skills', text: 'Technical Skills Training' },
                  { value: 'leadership', text: 'Leadership Development' },
                  { value: 'mentorship', text: 'Mentorship Programs' },
                  { value: 'conferences', text: 'Conference Attendance' },
                  { value: 'certifications', text: 'Professional Certifications' },
                ],
              },
            ],
          },
        ],
      },
      defaultSettings: {
        isAnonymous: false,
        allowMultipleSubmissions: false,
        sendReminders: true,
        reminderFrequency: 'weekly',
      },
    },
  });

  // Create Surveys with realistic responses and analytics data
  console.log('📊 Creating surveys and sample data...');

  const q1EngagementSurvey = await prisma.survey.create({
    data: {
      organizationId: techCorp.id,
      templateId: engagementTemplate.id,
      createdById: adminUser.id,
      title: 'Q1 2024 Employee Engagement Survey',
      description: 'Our quarterly engagement survey to understand employee satisfaction and areas for improvement.',
      category: 'ENGAGEMENT',
      status: 'CLOSED',
      questionSchema: engagementTemplate.questionSchema,
      settings: {
        isAnonymous: false,
        allowMultiple: false,
        sendReminders: true,
        reminderDays: [3, 7, 14],
      },
      version: 1,
      launchDate: new Date('2024-01-15'),
      closeDate: new Date('2024-02-15'),
      publishedAt: new Date('2024-01-15'),
      isAnonymous: false,
      allowMultiple: false,
    },
  });

  // Create realistic survey responses
  const responseData = [
    {
      userId: frontendDev1.id,
      data: {
        job_satisfaction: 4,
        work_life_balance: 3,
        recommend_company: 'probably',
        feedback: 'Great team culture, but could use better work-life balance policies.',
        career_development: 4,
        development_interests: ['technical_skills', 'mentorship'],
      },
      completionTime: 420,
    },
    {
      userId: frontendDev2.id,
      data: {
        job_satisfaction: 5,
        work_life_balance: 4,
        recommend_company: 'definitely',
        feedback: 'Love working here! The team is amazing and the projects are challenging.',
        career_development: 3,
        development_interests: ['technical_skills', 'conferences'],
      },
      completionTime: 380,
    },
    {
      userId: backendDev1.id,
      data: {
        job_satisfaction: 3,
        work_life_balance: 2,
        recommend_company: 'maybe',
        feedback: 'Work is interesting but hours are too long. Need better project planning.',
        career_development: 2,
        development_interests: ['leadership', 'mentorship'],
      },
      completionTime: 510,
    },
    {
      userId: backendDev2.id,
      data: {
        job_satisfaction: 4,
        work_life_balance: 4,
        recommend_company: 'probably',
        feedback: 'Good company overall. Would like more remote work options.',
        career_development: 4,
        development_interests: ['technical_skills', 'certifications'],
      },
      completionTime: 340,
    },
    {
      userId: engManager.id,
      data: {
        job_satisfaction: 5,
        work_life_balance: 3,
        recommend_company: 'definitely',
        feedback: 'Great leadership team and vision. Could improve on resource allocation.',
        career_development: 5,
        development_interests: ['leadership', 'mentorship'],
      },
      completionTime: 290,
    },
  ];

  for (const response of responseData) {
    const completedAt = new Date('2024-01-20');
    completedAt.setHours(completedAt.getHours() + Math.random() * 24);

    await prisma.surveyResponse.create({
      data: {
        surveyId: q1EngagementSurvey.id,
        userId: response.userId,
        sessionId: `session_${response.userId}_${Date.now()}`,
        responseData: response.data,
        metadata: {
          browser: 'Chrome',
          os: 'macOS',
          device: 'desktop',
          referrer: 'email',
        },
        status: 'SUBMITTED',
        startedAt: new Date(completedAt.getTime() - response.completionTime * 1000),
        completedAt: completedAt,
        submittedAt: completedAt,
        completionTime: response.completionTime,
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        isPartial: false,
      },
    });
  }

  // Create Analytics
  await prisma.surveyAnalytics.create({
    data: {
      surveyId: q1EngagementSurvey.id,
      totalInvited: 8,
      totalStarted: 5,
      totalCompleted: 5,
      completionRate: 62.5,
      averageCompletionTime: 388,
      responsesByDepartment: {
        engineering: 4,
        hr: 0,
        marketing: 1,
      },
      responsesByRole: {
        EMPLOYEE: 4,
        MANAGER: 1,
      },
      responseDistribution: {
        job_satisfaction: {
          1: 0, 2: 0, 3: 1, 4: 2, 5: 2,
          average: 4.0,
        },
        work_life_balance: {
          1: 0, 2: 1, 3: 1, 4: 2, 5: 1,
          average: 3.4,
        },
      },
      sentimentScores: {
        positive: 0.6,
        negative: 0.2,
        neutral: 0.2,
        overall: 'positive',
      },
      keyInsights: [
        {
          type: 'strength',
          message: 'High job satisfaction scores (4.0/5.0 average)',
          confidence: 0.85,
        },
      ],
      lastCalculatedAt: new Date(),
    },
  });

  // Create AI Insights
  await prisma.aIInsight.create({
    data: {
      surveyId: q1EngagementSurvey.id,
      insightType: 'RESPONSE_PATTERN',
      title: 'Work-Life Balance Concerns in Engineering',
      description: 'Engineering team shows lower work-life balance scores compared to other departments.',
      data: {
        departmentComparison: {
          engineering: 2.8,
          marketing: 4.0,
          hr: 3.5,
        },
        correlationFactors: ['working_hours', 'project_pressure'],
      },
      confidence: 0.79,
      priority: 'HIGH',
      actionable: true,
      recommendedActions: [
        {
          action: 'Review engineering team workload',
          effort: 'medium',
          impact: 'high',
        },
      ],
      isReviewed: false,
    },
  });

  console.log('✅ Database seeded successfully!');
  console.log('\n📊 Created:');
  console.log(`  • 2 Organizations`);
  console.log(`  • 5 Departments (hierarchical)`);
  console.log(`  • 8 Users (various roles)`);
  console.log(`  • 1 Survey Template`);
  console.log(`  • 1 Survey with 5 responses`);
  console.log(`  • Analytics & AI Insights`);
  console.log('\n🔐 Test Login:');
  console.log(`  Admin: admin@techcorp.com / password123`);
  console.log(`  Employee: alice@techcorp.com / password123`);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
import { ComponentCollection, Serializer, Question } from 'survey-creator-core';
import { SurveyModel, Helpers } from 'survey-core';

// Employee Satisfaction Scale (1-10 with emoji indicators)
export class EmployeeSatisfactionQuestion extends Question {
  getType(): string {
    return 'employee-satisfaction';
  }

  protected onPropertyValueChanged(name: string, oldValue: any, newValue: any): void {
    super.onPropertyValueChanged(name, oldValue, newValue);
  }

  getTemplate(): string {
    return 'employee-satisfaction';
  }
}

// Culture Fit Assessment (specialized rating with culture-specific labels)
export class CultureFitQuestion extends Question {
  getType(): string {
    return 'culture-fit';
  }

  getTemplate(): string {
    return 'culture-fit';
  }
}

// Manager Effectiveness Scale
export class ManagerEffectivenessQuestion extends Question {
  getType(): string {
    return 'manager-effectiveness';
  }

  getTemplate(): string {
    return 'manager-effectiveness';
  }
}

// Work-Life Balance Wheel
export class WorkLifeBalanceQuestion extends Question {
  getType(): string {
    return 'work-life-balance';
  }

  getTemplate(): string {
    return 'work-life-balance';
  }
}

// Team Collaboration Matrix
export class TeamCollaborationQuestion extends Question {
  getType(): string {
    return 'team-collaboration';
  }

  getTemplate(): string {
    return 'team-collaboration';
  }
}

// Priority Ranking for Development Areas
export class DevelopmentPrioritiesQuestion extends Question {
  getType(): string {
    return 'development-priorities';
  }

  getTemplate(): string {
    return 'development-priorities';
  }
}

// Wellness Check Slider
export class WellnessCheckQuestion extends Question {
  getType(): string {
    return 'wellness-check';
  }

  getTemplate(): string {
    return 'wellness-check';
  }
}

// Recognition Preference
export class RecognitionPreferenceQuestion extends Question {
  getType(): string {
    return 'recognition-preference';
  }

  getTemplate(): string {
    return 'recognition-preference';
  }
}

// Register all custom question types
export function registerCustomQuestionTypes(): void {
  // Employee Satisfaction Scale
  Serializer.addClass(
    'employee-satisfaction',
    [
      { name: 'showEmojis:boolean', default: true },
      { name: 'minValue:number', default: 1 },
      { name: 'maxValue:number', default: 10 },
      { name: 'leftLabel:text', default: 'Very Dissatisfied' },
      { name: 'rightLabel:text', default: 'Very Satisfied' },
      { name: 'showLabels:boolean', default: true }
    ],
    function () {
      return new EmployeeSatisfactionQuestion('');
    },
    'question'
  );

  // Culture Fit Assessment
  Serializer.addClass(
    'culture-fit',
    [
      { name: 'dimensions:array', default: [
        'Values Alignment',
        'Communication Style',
        'Work Approach',
        'Team Integration',
        'Growth Mindset'
      ]},
      { name: 'scaleType', choices: ['agreement', 'frequency', 'effectiveness'], default: 'agreement' }
    ],
    function () {
      return new CultureFitQuestion('');
    },
    'question'
  );

  // Manager Effectiveness Scale
  Serializer.addClass(
    'manager-effectiveness',
    [
      { name: 'categories:array', default: [
        'Communication',
        'Feedback & Coaching',
        'Goal Setting',
        'Development Support',
        'Recognition'
      ]},
      { name: 'allowComments:boolean', default: true }
    ],
    function () {
      return new ManagerEffectivenessQuestion('');
    },
    'question'
  );

  // Work-Life Balance Wheel
  Serializer.addClass(
    'work-life-balance',
    [
      { name: 'dimensions:array', default: [
        'Workload Management',
        'Schedule Flexibility',
        'Time Off Usage',
        'Stress Level',
        'Personal Time',
        'Health & Wellness'
      ]},
      { name: 'visualStyle', choices: ['wheel', 'bars', 'grid'], default: 'wheel' }
    ],
    function () {
      return new WorkLifeBalanceQuestion('');
    },
    'question'
  );

  // Team Collaboration Matrix
  Serializer.addClass(
    'team-collaboration',
    [
      { name: 'teamMembers:array', default: [] },
      { name: 'collaborationAspects:array', default: [
        'Communication',
        'Knowledge Sharing',
        'Support',
        'Conflict Resolution'
      ]},
      { name: 'allowSelfAssessment:boolean', default: false }
    ],
    function () {
      return new TeamCollaborationQuestion('');
    },
    'question'
  );

  // Development Priorities Ranking
  Serializer.addClass(
    'development-priorities',
    [
      { name: 'developmentAreas:array', default: [
        'Technical Skills',
        'Leadership Skills',
        'Communication Skills',
        'Project Management',
        'Industry Knowledge',
        'Mentoring Others'
      ]},
      { name: 'maxSelections:number', default: 3 }
    ],
    function () {
      return new DevelopmentPrioritiesQuestion('');
    },
    'question'
  );

  // Wellness Check Slider
  Serializer.addClass(
    'wellness-check',
    [
      { name: 'wellnessAreas:array', default: [
        'Physical Health',
        'Mental Health',
        'Stress Level',
        'Energy Level',
        'Sleep Quality',
        'Work Satisfaction'
      ]},
      { name: 'showTrends:boolean', default: true },
      { name: 'confidential:boolean', default: true }
    ],
    function () {
      return new WellnessCheckQuestion('');
    },
    'question'
  );

  // Recognition Preference
  Serializer.addClass(
    'recognition-preference',
    [
      { name: 'recognitionTypes:array', default: [
        'Public Praise',
        'Private Feedback',
        'Career Development',
        'Monetary Rewards',
        'Flexible Benefits',
        'Team Celebrations'
      ]},
      { name: 'allowCustom:boolean', default: true }
    ],
    function () {
      return new RecognitionPreferenceQuestion('');
    },
    'question'
  );
}

// Custom question definitions for the toolbox
export const CUSTOM_QUESTION_DEFINITIONS = [
  {
    name: 'employee-satisfaction',
    displayName: 'Employee Satisfaction Scale',
    iconName: 'icon-rating',
    category: 'Employee Experience',
    json: {
      type: 'employee-satisfaction',
      name: 'satisfaction_rating',
      title: 'How satisfied are you with your current role?',
      showEmojis: true,
      minValue: 1,
      maxValue: 10,
      leftLabel: 'Very Dissatisfied',
      rightLabel: 'Very Satisfied',
      isRequired: true
    }
  },
  {
    name: 'culture-fit',
    displayName: 'Culture Fit Assessment',
    iconName: 'icon-matrix',
    category: 'Culture & Values',
    json: {
      type: 'culture-fit',
      name: 'culture_alignment',
      title: 'Rate how well you align with our company culture:',
      dimensions: [
        'Values Alignment',
        'Communication Style',
        'Work Approach',
        'Team Integration',
        'Growth Mindset'
      ],
      scaleType: 'agreement'
    }
  },
  {
    name: 'manager-effectiveness',
    displayName: 'Manager Effectiveness',
    iconName: 'icon-matrix',
    category: 'Leadership',
    json: {
      type: 'manager-effectiveness',
      name: 'manager_rating',
      title: 'Rate your manager\'s effectiveness in these areas:',
      categories: [
        'Communication',
        'Feedback & Coaching',
        'Goal Setting',
        'Development Support',
        'Recognition'
      ],
      allowComments: true
    }
  },
  {
    name: 'work-life-balance',
    displayName: 'Work-Life Balance Wheel',
    iconName: 'icon-rating',
    category: 'Wellness',
    json: {
      type: 'work-life-balance',
      name: 'balance_assessment',
      title: 'Assess your work-life balance in these areas:',
      dimensions: [
        'Workload Management',
        'Schedule Flexibility',
        'Time Off Usage',
        'Stress Level',
        'Personal Time',
        'Health & Wellness'
      ],
      visualStyle: 'wheel'
    }
  },
  {
    name: 'team-collaboration',
    displayName: 'Team Collaboration Matrix',
    iconName: 'icon-matrix',
    category: 'Team Dynamics',
    json: {
      type: 'team-collaboration',
      name: 'team_collab',
      title: 'Rate collaboration effectiveness with your team:',
      collaborationAspects: [
        'Communication',
        'Knowledge Sharing',
        'Support',
        'Conflict Resolution'
      ],
      allowSelfAssessment: false
    }
  },
  {
    name: 'development-priorities',
    displayName: 'Development Priorities',
    iconName: 'icon-ranking',
    category: 'Career Development',
    json: {
      type: 'development-priorities',
      name: 'dev_priorities',
      title: 'Select your top 3 development priorities:',
      developmentAreas: [
        'Technical Skills',
        'Leadership Skills',
        'Communication Skills',
        'Project Management',
        'Industry Knowledge',
        'Mentoring Others'
      ],
      maxSelections: 3
    }
  },
  {
    name: 'wellness-check',
    displayName: 'Wellness Check',
    iconName: 'icon-rating',
    category: 'Wellness',
    json: {
      type: 'wellness-check',
      name: 'wellness_status',
      title: 'Rate your current wellness in these areas:',
      wellnessAreas: [
        'Physical Health',
        'Mental Health',
        'Stress Level',
        'Energy Level',
        'Sleep Quality',
        'Work Satisfaction'
      ],
      showTrends: true,
      confidential: true
    }
  },
  {
    name: 'recognition-preference',
    displayName: 'Recognition Preferences',
    iconName: 'icon-ranking',
    category: 'Employee Experience',
    json: {
      type: 'recognition-preference',
      name: 'recognition_prefs',
      title: 'Rank your preferred types of recognition:',
      recognitionTypes: [
        'Public Praise',
        'Private Feedback',
        'Career Development',
        'Monetary Rewards',
        'Flexible Benefits',
        'Team Celebrations'
      ],
      allowCustom: true
    }
  }
];

// Question library for easy insertion
export const EMPLOYEE_QUESTION_LIBRARY = {
  engagement: [
    {
      name: 'job_satisfaction',
      type: 'rating',
      title: 'How satisfied are you with your job overall?',
      description: 'Rate from 1 (very dissatisfied) to 10 (very satisfied)',
      minValue: 1,
      maxValue: 10,
      isRequired: true
    },
    {
      name: 'company_recommend',
      type: 'rating',
      title: 'How likely are you to recommend this company as a great place to work?',
      description: 'Rate from 1 (not at all likely) to 10 (extremely likely)',
      minValue: 1,
      maxValue: 10,
      isRequired: true
    },
    {
      name: 'engagement_factors',
      type: 'checkbox',
      title: 'What factors most contribute to your job engagement?',
      description: 'Select all that apply',
      choices: [
        'Meaningful work',
        'Growth opportunities',
        'Recognition and appreciation',
        'Work-life balance',
        'Compensation and benefits',
        'Team relationships',
        'Management support',
        'Company culture',
        'Autonomy and flexibility'
      ],
      hasOther: true
    }
  ],

  manager_feedback: [
    {
      name: 'manager_communication',
      type: 'rating',
      title: 'How effective is your manager at communicating expectations?',
      minValue: 1,
      maxValue: 5,
      isRequired: true
    },
    {
      name: 'feedback_frequency',
      type: 'radiogroup',
      title: 'How often do you receive feedback from your manager?',
      choices: [
        'Weekly',
        'Bi-weekly',
        'Monthly',
        'Quarterly',
        'Rarely',
        'Never'
      ],
      isRequired: true
    },
    {
      name: 'manager_strengths',
      type: 'textarea',
      title: 'What are your manager\'s greatest strengths?',
      placeholder: 'Describe what your manager does well...',
      rows: 3
    },
    {
      name: 'manager_improvements',
      type: 'textarea',
      title: 'What could your manager do differently to better support you?',
      placeholder: 'Constructive suggestions for improvement...',
      rows: 3
    }
  ],

  wellness: [
    {
      name: 'stress_level',
      type: 'rating',
      title: 'What is your current stress level at work?',
      description: 'Rate from 1 (no stress) to 10 (extremely stressed)',
      minValue: 1,
      maxValue: 10,
      isRequired: true
    },
    {
      name: 'work_life_balance',
      type: 'rating',
      title: 'How satisfied are you with your work-life balance?',
      description: 'Rate from 1 (very dissatisfied) to 10 (very satisfied)',
      minValue: 1,
      maxValue: 10,
      isRequired: true
    },
    {
      name: 'wellness_support',
      type: 'checkbox',
      title: 'What wellness support would be most helpful to you?',
      description: 'Select all that apply',
      choices: [
        'Mental health counseling',
        'Stress management workshops',
        'Fitness programs',
        'Flexible work arrangements',
        'Meditation/mindfulness sessions',
        'Financial wellness resources',
        'Time management training',
        'Ergonomic workspace improvements'
      ],
      hasOther: true
    }
  ],

  development: [
    {
      name: 'growth_satisfaction',
      type: 'rating',
      title: 'How satisfied are you with your professional growth opportunities?',
      minValue: 1,
      maxValue: 10,
      isRequired: true
    },
    {
      name: 'skill_development',
      type: 'checkbox',
      title: 'Which skills would you most like to develop?',
      description: 'Select your top priorities',
      choices: [
        'Technical/job-specific skills',
        'Leadership and management',
        'Communication and presentation',
        'Problem-solving and critical thinking',
        'Project management',
        'Data analysis and interpretation',
        'Customer service excellence',
        'Cross-functional collaboration'
      ],
      hasOther: true
    },
    {
      name: 'learning_preferences',
      type: 'radiogroup',
      title: 'What is your preferred learning method?',
      choices: [
        'Online courses and tutorials',
        'In-person workshops and training',
        'Mentoring and coaching',
        'On-the-job learning',
        'Conference attendance',
        'Reading and self-study',
        'Peer learning and discussion groups'
      ],
      hasOther: true
    }
  ],

  culture: [
    {
      name: 'culture_values',
      type: 'matrix',
      title: 'How well do you feel our company lives up to these values?',
      columns: [
        { value: 1, text: 'Not at all' },
        { value: 2, text: 'Slightly' },
        { value: 3, text: 'Moderately' },
        { value: 4, text: 'Very much' },
        { value: 5, text: 'Completely' }
      ],
      rows: [
        { value: 'integrity', text: 'Integrity and honesty' },
        { value: 'innovation', text: 'Innovation and creativity' },
        { value: 'collaboration', text: 'Collaboration and teamwork' },
        { value: 'inclusion', text: 'Diversity and inclusion' },
        { value: 'customer_focus', text: 'Customer focus' },
        { value: 'excellence', text: 'Excellence and quality' }
      ],
      isRequired: true
    },
    {
      name: 'inclusion_belonging',
      type: 'rating',
      title: 'How much do you feel you belong at this company?',
      description: 'Rate from 1 (don\'t belong at all) to 10 (completely belong)',
      minValue: 1,
      maxValue: 10,
      isRequired: true
    }
  ]
};

// Role-based question sets
export const ROLE_BASED_QUESTIONS = {
  MANAGER: {
    leadership: [
      {
        name: 'team_engagement',
        type: 'rating',
        title: 'How engaged do you feel your team is?',
        minValue: 1,
        maxValue: 10,
        isRequired: true
      },
      {
        name: 'leadership_challenges',
        type: 'checkbox',
        title: 'What are your biggest leadership challenges?',
        choices: [
          'Motivating team members',
          'Managing performance issues',
          'Delegating effectively',
          'Providing constructive feedback',
          'Building team cohesion',
          'Managing up to senior leadership',
          'Balancing team and individual needs',
          'Driving innovation and change'
        ],
        hasOther: true
      },
      {
        name: 'support_needed',
        type: 'textarea',
        title: 'What support do you need to be a more effective leader?',
        placeholder: 'Describe what would help you in your leadership role...',
        rows: 3
      }
    ],
    team_management: [
      {
        name: 'team_performance',
        type: 'rating',
        title: 'How satisfied are you with your team\'s overall performance?',
        minValue: 1,
        maxValue: 10,
        isRequired: true
      },
      {
        name: 'team_development',
        type: 'matrix',
        title: 'Rate your team\'s capabilities in these areas:',
        columns: [
          { value: 1, text: 'Needs Improvement' },
          { value: 2, text: 'Developing' },
          { value: 3, text: 'Proficient' },
          { value: 4, text: 'Advanced' },
          { value: 5, text: 'Expert' }
        ],
        rows: [
          { value: 'technical_skills', text: 'Technical Skills' },
          { value: 'communication', text: 'Communication' },
          { value: 'collaboration', text: 'Collaboration' },
          { value: 'problem_solving', text: 'Problem Solving' },
          { value: 'adaptability', text: 'Adaptability' }
        ]
      }
    ]
  },

  EMPLOYEE: {
    individual_contributor: [
      {
        name: 'autonomy_level',
        type: 'rating',
        title: 'How much autonomy do you have in your role?',
        description: 'Rate from 1 (no autonomy) to 10 (complete autonomy)',
        minValue: 1,
        maxValue: 10,
        isRequired: true
      },
      {
        name: 'skill_utilization',
        type: 'rating',
        title: 'How well does your current role utilize your skills and talents?',
        minValue: 1,
        maxValue: 10,
        isRequired: true
      },
      {
        name: 'career_aspirations',
        type: 'textarea',
        title: 'What are your career goals for the next 1-2 years?',
        placeholder: 'Describe your career aspirations...',
        rows: 3
      }
    ]
  }
};

// Conditional logic helpers
export const CONDITIONAL_LOGIC_TEMPLATES = {
  followUpOnNegative: (questionName: string, threshold: number = 5) => ({
    visibleIf: `{${questionName}} <= ${threshold}`,
    type: 'textarea',
    title: 'Can you tell us more about your response?',
    placeholder: 'Please provide additional details...',
    rows: 3
  }),

  managerSpecific: (condition: string) => ({
    visibleIf: `{user_role} = "MANAGER" and ${condition}`,
  }),

  tenureBasedQuestions: (minMonths: number) => ({
    visibleIf: `{tenure_months} >= ${minMonths}`,
  }),

  departmentSpecific: (departments: string[]) => ({
    visibleIf: departments.map(dept => `{department} = "${dept}"`).join(' or '),
  })
};


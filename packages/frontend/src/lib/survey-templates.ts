import type { SurveyDefinition, SurveyCategory } from '@/types';

export interface SurveyTemplate {
  id: string;
  title: string;
  description: string;
  category: SurveyCategory;
  tags: string[];
  targetRole?: 'MANAGER' | 'EMPLOYEE' | 'ALL';
  estimatedTime: number; // in minutes
  questionCount: number;
  isRecommended?: boolean;
  surveyDefinition: SurveyDefinition;
}

// Employee Engagement Survey Template
const ENGAGEMENT_TEMPLATE: SurveyTemplate = {
  id: 'engagement-comprehensive',
  title: 'Employee Engagement Survey',
  description: 'Comprehensive annual engagement survey to measure employee satisfaction, motivation, and commitment to the organization.',
  category: 'ENGAGEMENT',
  tags: ['engagement', 'satisfaction', 'motivation', 'culture'],
  targetRole: 'ALL',
  estimatedTime: 15,
  questionCount: 25,
  isRecommended: true,
  surveyDefinition: {
    title: 'Employee Engagement Survey 2024',
    description: 'Help us understand your experience at work and how we can improve together.',
    showProgressBar: true,
    showQuestionNumbers: false,
    checkErrorsMode: 'onNextPage',
    firstPageIsStarted: false,
    completedHtml: '<h3>Thank you for your feedback!</h3><p>Your responses are valuable to us and will help us create a better workplace for everyone.</p>',
    pages: [
      {
        name: 'introduction',
        title: 'Welcome',
        description: 'Your feedback matters and will help us improve our workplace culture.',
        elements: [
          {
            type: 'html',
            name: 'intro_message',
            title: '',
            html: `
              <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                <h3 style="color: #1e40af; margin-bottom: 10px;">Your Voice Matters</h3>
                <p>This survey is anonymous and takes about 15 minutes to complete. Your honest feedback helps us:</p>
                <ul style="margin: 10px 0;">
                  <li>Understand what's working well</li>
                  <li>Identify areas for improvement</li>
                  <li>Make informed decisions about workplace policies</li>
                  <li>Create a better environment for everyone</li>
                </ul>
                <p><strong>All responses are confidential and anonymous.</strong></p>
              </div>
            `
          }
        ]
      },
      {
        name: 'overall_satisfaction',
        title: 'Overall Job Satisfaction',
        elements: [
          {
            type: 'rating',
            name: 'overall_satisfaction',
            title: 'Overall, how satisfied are you with your job?',
            description: 'Rate your overall job satisfaction on a scale of 1 to 10',
            isRequired: true,
            minValue: 1,
            maxValue: 10
          },
          {
            type: 'rating',
            name: 'recommend_company',
            title: 'How likely are you to recommend this company as a great place to work?',
            description: 'Rate from 1 (not at all likely) to 10 (extremely likely)',
            isRequired: true,
            minValue: 1,
            maxValue: 10
          },
          {
            type: 'textarea',
            name: 'satisfaction_reasons',
            title: 'What are the main factors that influence your job satisfaction?',
            description: 'Please share what makes your work experience positive or negative',
            placeholder: 'Share your thoughts here...',
            rows: 4
          }
        ]
      },
      {
        name: 'work_environment',
        title: 'Work Environment & Culture',
        elements: [
          {
            type: 'matrix',
            name: 'work_environment_ratings',
            title: 'Please rate the following aspects of your work environment:',
            isRequired: true,
            columns: [
              { value: 1, text: 'Strongly Disagree' },
              { value: 2, text: 'Disagree' },
              { value: 3, text: 'Neutral' },
              { value: 4, text: 'Agree' },
              { value: 5, text: 'Strongly Agree' }
            ],
            rows: [
              { value: 'psychological_safety', text: 'I feel psychologically safe to express my opinions' },
              { value: 'inclusion', text: 'I feel included and valued as a team member' },
              { value: 'collaboration', text: 'There is good collaboration between teams' },
              { value: 'innovation', text: 'I am encouraged to be creative and innovative' },
              { value: 'work_life_balance', text: 'I have a good work-life balance' }
            ]
          },
          {
            type: 'radiogroup',
            name: 'culture_alignment',
            title: 'How well do you feel the company culture aligns with your values?',
            isRequired: true,
            choices: [
              'Extremely well aligned',
              'Very well aligned',
              'Somewhat aligned',
              'Not very aligned',
              'Not aligned at all'
            ]
          }
        ]
      },
      {
        name: 'management_leadership',
        title: 'Management & Leadership',
        elements: [
          {
            type: 'matrix',
            name: 'manager_effectiveness',
            title: 'Please rate your direct manager on the following:',
            isRequired: true,
            columns: [
              { value: 1, text: 'Poor' },
              { value: 2, text: 'Fair' },
              { value: 3, text: 'Good' },
              { value: 4, text: 'Very Good' },
              { value: 5, text: 'Excellent' }
            ],
            rows: [
              { value: 'clear_expectations', text: 'Provides clear expectations and goals' },
              { value: 'regular_feedback', text: 'Gives regular and constructive feedback' },
              { value: 'career_support', text: 'Supports my career development' },
              { value: 'recognition', text: 'Recognizes my contributions and achievements' },
              { value: 'trust_autonomy', text: 'Trusts me to work autonomously' }
            ]
          },
          {
            type: 'textarea',
            name: 'manager_feedback',
            title: 'What could your manager do differently to better support you?',
            placeholder: 'Share your suggestions for improvement...',
            rows: 3
          }
        ]
      },
      {
        name: 'growth_development',
        title: 'Growth & Development',
        elements: [
          {
            type: 'rating',
            name: 'growth_opportunities',
            title: 'How satisfied are you with the growth and development opportunities available to you?',
            isRequired: true,
            minValue: 1,
            maxValue: 10
          },
          {
            type: 'checkbox',
            name: 'learning_interests',
            title: 'Which types of learning and development opportunities interest you most?',
            description: 'Select all that apply',
            choices: [
              'Technical skills training',
              'Leadership development programs',
              'Mentoring and coaching',
              'Conference attendance',
              'Online courses and certifications',
              'Cross-functional project assignments',
              'Internal mobility opportunities',
              'External educational programs'
            ],
            hasOther: true,
            otherText: 'Other (please specify)'
          },
          {
            type: 'radiogroup',
            name: 'career_path_clarity',
            title: 'How clear are you about your potential career path within the company?',
            isRequired: true,
            choices: [
              'Very clear',
              'Somewhat clear',
              'Neutral',
              'Somewhat unclear',
              'Very unclear'
            ]
          }
        ]
      },
      {
        name: 'compensation_benefits',
        title: 'Compensation & Benefits',
        elements: [
          {
            type: 'rating',
            name: 'compensation_satisfaction',
            title: 'How satisfied are you with your overall compensation package?',
            description: 'Consider salary, bonuses, and benefits',
            isRequired: true,
            minValue: 1,
            maxValue: 10
          },
          {
            type: 'checkbox',
            name: 'benefits_importance',
            title: 'Which benefits are most important to you?',
            description: 'Select your top 5 priorities',
            choices: [
              'Health insurance coverage',
              'Retirement savings plan (401k)',
              'Flexible working arrangements',
              'Paid time off and vacation',
              'Professional development budget',
              'Mental health and wellness programs',
              'Parental leave policies',
              'Stock options or equity',
              'Commuter benefits',
              'Employee discounts'
            ]
          }
        ]
      },
      {
        name: 'communication',
        title: 'Communication & Information',
        elements: [
          {
            type: 'matrix',
            name: 'communication_effectiveness',
            title: 'How effectively does the company communicate about:',
            isRequired: true,
            columns: [
              { value: 1, text: 'Very Poor' },
              { value: 2, text: 'Poor' },
              { value: 3, text: 'Average' },
              { value: 4, text: 'Good' },
              { value: 5, text: 'Excellent' }
            ],
            rows: [
              { value: 'company_vision', text: 'Company vision and strategy' },
              { value: 'policy_changes', text: 'Policy changes and updates' },
              { value: 'performance_expectations', text: 'Performance expectations' },
              { value: 'organizational_changes', text: 'Organizational changes' },
              { value: 'decision_rationale', text: 'Reasoning behind major decisions' }
            ]
          }
        ]
      },
      {
        name: 'final_thoughts',
        title: 'Additional Feedback',
        elements: [
          {
            type: 'textarea',
            name: 'improvements',
            title: 'What is one thing the company should start doing to improve the employee experience?',
            placeholder: 'Share your suggestions...',
            rows: 3
          },
          {
            type: 'textarea',
            name: 'appreciation',
            title: 'What is one thing the company is doing well that should be continued?',
            placeholder: 'Share what you appreciate...',
            rows: 3
          },
          {
            type: 'textarea',
            name: 'additional_comments',
            title: 'Any additional comments or feedback?',
            placeholder: 'Anything else you\'d like to share...',
            rows: 4
          }
        ]
      }
    ]
  }
};

// Pulse Survey Template - Quick Check-in
const PULSE_TEMPLATE: SurveyTemplate = {
  id: 'pulse-quick',
  title: 'Pulse Survey - Quick Check-in',
  description: 'Short monthly pulse survey to track team mood, workload, and immediate concerns.',
  category: 'PULSE',
  tags: ['pulse', 'quick', 'mood', 'workload'],
  targetRole: 'ALL',
  estimatedTime: 3,
  questionCount: 8,
  isRecommended: true,
  surveyDefinition: {
    title: 'Monthly Pulse Check',
    description: 'A quick check-in on how things are going - takes less than 3 minutes!',
    showProgressBar: true,
    showQuestionNumbers: false,
    completedHtml: '<h3>Thanks for checking in!</h3><p>Your pulse feedback helps us stay connected with how you\'re doing.</p>',
    pages: [
      {
        name: 'pulse_check',
        title: 'How are you doing?',
        elements: [
          {
            type: 'rating',
            name: 'overall_mood',
            title: 'How are you feeling about work this week?',
            description: '1 = Struggling, 5 = Thriving',
            isRequired: true,
            minValue: 1,
            maxValue: 5
          },
          {
            type: 'rating',
            name: 'workload_rating',
            title: 'How manageable is your current workload?',
            description: '1 = Overwhelming, 5 = Very manageable',
            isRequired: true,
            minValue: 1,
            maxValue: 5
          },
          {
            type: 'radiogroup',
            name: 'support_needed',
            title: 'Do you need additional support with anything?',
            choices: [
              'No, I\'m doing well',
              'Could use some help with workload',
              'Need technical support',
              'Could use career guidance',
              'Need help with team dynamics',
              'Other support needed'
            ]
          },
          {
            type: 'text',
            name: 'priority_focus',
            title: 'What\'s your top priority this week?',
            placeholder: 'One main thing you\'re focusing on...'
          },
          {
            type: 'textarea',
            name: 'blockers',
            title: 'Any obstacles or blockers we should know about?',
            placeholder: 'What\'s getting in the way of your success?',
            rows: 2
          },
          {
            type: 'radiogroup',
            name: 'team_collaboration',
            title: 'How\'s the collaboration within your team?',
            choices: [
              'Excellent - very smooth',
              'Good - mostly effective',
              'Okay - some minor issues',
              'Challenging - needs improvement',
              'Poor - significant problems'
            ]
          },
          {
            type: 'textarea',
            name: 'wins_celebration',
            title: 'Any wins or achievements to celebrate?',
            placeholder: 'Share something positive from this week!',
            rows: 2
          },
          {
            type: 'textarea',
            name: 'quick_feedback',
            title: 'Anything else on your mind?',
            placeholder: 'Quick thoughts, suggestions, or concerns...',
            rows: 2
          }
        ]
      }
    ]
  }
};

// Manager Feedback Template
const MANAGER_FEEDBACK_TEMPLATE: SurveyTemplate = {
  id: 'manager-360-feedback',
  title: '360° Manager Feedback',
  description: 'Comprehensive feedback survey for managers to receive input from their team members, peers, and supervisors.',
  category: 'FEEDBACK',
  tags: ['360', 'manager', 'leadership', 'feedback'],
  targetRole: 'EMPLOYEE',
  estimatedTime: 10,
  questionCount: 18,
  surveyDefinition: {
    title: '360° Manager Feedback Survey',
    description: 'Your honest feedback helps our managers grow and improve their leadership skills.',
    showProgressBar: true,
    showQuestionNumbers: false,
    completedHtml: '<h3>Thank you for your valuable feedback!</h3><p>Your input helps us develop better leaders and create a more supportive work environment.</p>',
    pages: [
      {
        name: 'leadership_style',
        title: 'Leadership & Communication',
        elements: [
          {
            type: 'matrix',
            name: 'leadership_qualities',
            title: 'Rate your manager on the following leadership qualities:',
            isRequired: true,
            columns: [
              { value: 1, text: 'Poor' },
              { value: 2, text: 'Below Average' },
              { value: 3, text: 'Average' },
              { value: 4, text: 'Above Average' },
              { value: 5, text: 'Excellent' }
            ],
            rows: [
              { value: 'clear_communication', text: 'Communicates clearly and effectively' },
              { value: 'active_listening', text: 'Listens actively and considers input' },
              { value: 'decision_making', text: 'Makes timely and informed decisions' },
              { value: 'delegation', text: 'Delegates effectively and appropriately' },
              { value: 'conflict_resolution', text: 'Handles conflicts constructively' }
            ]
          }
        ]
      },
      {
        name: 'team_management',
        title: 'Team Management',
        elements: [
          {
            type: 'matrix',
            name: 'team_leadership',
            title: 'How well does your manager:',
            isRequired: true,
            columns: [
              { value: 1, text: 'Never' },
              { value: 2, text: 'Rarely' },
              { value: 3, text: 'Sometimes' },
              { value: 4, text: 'Often' },
              { value: 5, text: 'Always' }
            ],
            rows: [
              { value: 'set_expectations', text: 'Set clear expectations and goals' },
              { value: 'provide_feedback', text: 'Provide regular, constructive feedback' },
              { value: 'recognize_achievements', text: 'Recognize and celebrate achievements' },
              { value: 'support_development', text: 'Support team member development' },
              { value: 'foster_collaboration', text: 'Foster team collaboration and unity' }
            ]
          }
        ]
      },
      {
        name: 'specific_feedback',
        title: 'Detailed Feedback',
        elements: [
          {
            type: 'textarea',
            name: 'strengths',
            title: 'What are your manager\'s greatest strengths?',
            placeholder: 'Share what your manager does really well...',
            rows: 3,
            isRequired: true
          },
          {
            type: 'textarea',
            name: 'improvement_areas',
            title: 'What areas could your manager improve in?',
            placeholder: 'Constructive suggestions for growth...',
            rows: 3,
            isRequired: true
          },
          {
            type: 'textarea',
            name: 'support_needs',
            title: 'How could your manager better support you in your role?',
            placeholder: 'Specific ways they could help you succeed...',
            rows: 3
          },
          {
            type: 'textarea',
            name: 'additional_feedback',
            title: 'Any additional feedback or comments?',
            placeholder: 'Other thoughts about leadership style, communication, etc.',
            rows: 3
          }
        ]
      }
    ]
  }
};

// Onboarding Experience Template
const ONBOARDING_TEMPLATE: SurveyTemplate = {
  id: 'onboarding-experience',
  title: 'New Employee Onboarding Experience',
  description: 'Comprehensive feedback survey for new hires to evaluate their onboarding experience and early impressions.',
  category: 'ONBOARDING',
  tags: ['onboarding', 'new hire', 'first impressions', 'integration'],
  targetRole: 'EMPLOYEE',
  estimatedTime: 12,
  questionCount: 20,
  surveyDefinition: {
    title: 'Your Onboarding Experience',
    description: 'Help us improve our onboarding process for future new hires by sharing your experience.',
    showProgressBar: true,
    showQuestionNumbers: false,
    completedHtml: '<h3>Welcome to the team!</h3><p>Thank you for sharing your onboarding experience. Your feedback helps us welcome future team members even better.</p>',
    pages: [
      {
        name: 'pre_start',
        title: 'Before Your First Day',
        elements: [
          {
            type: 'matrix',
            name: 'pre_start_experience',
            title: 'Rate your experience before your first day:',
            isRequired: true,
            columns: [
              { value: 1, text: 'Poor' },
              { value: 2, text: 'Fair' },
              { value: 3, text: 'Good' },
              { value: 4, text: 'Very Good' },
              { value: 5, text: 'Excellent' }
            ],
            rows: [
              { value: 'communication_clarity', text: 'Clarity of communication about start date and logistics' },
              { value: 'preparation_materials', text: 'Usefulness of pre-start materials and information' },
              { value: 'technology_setup', text: 'Ease of technology setup and account creation' },
              { value: 'expectations_setting', text: 'Clear expectations about first day and week' }
            ]
          }
        ]
      },
      {
        name: 'first_week',
        title: 'Your First Week',
        elements: [
          {
            type: 'rating',
            name: 'first_day_rating',
            title: 'How would you rate your first day overall?',
            isRequired: true,
            minValue: 1,
            maxValue: 10
          },
          {
            type: 'matrix',
            name: 'first_week_support',
            title: 'During your first week, how well did we:',
            isRequired: true,
            columns: [
              { value: 1, text: 'Very Poor' },
              { value: 2, text: 'Poor' },
              { value: 3, text: 'Average' },
              { value: 4, text: 'Good' },
              { value: 5, text: 'Excellent' }
            ],
            rows: [
              { value: 'workspace_setup', text: 'Set up your workspace and equipment' },
              { value: 'introductions', text: 'Introduce you to team members and key people' },
              { value: 'role_explanation', text: 'Explain your role and responsibilities' },
              { value: 'company_overview', text: 'Provide company overview and culture introduction' },
              { value: 'initial_training', text: 'Provide necessary initial training and resources' }
            ]
          }
        ]
      },
      {
        name: 'integration_support',
        title: 'Integration & Support',
        elements: [
          {
            type: 'radiogroup',
            name: 'manager_support',
            title: 'How supported did you feel by your direct manager during onboarding?',
            isRequired: true,
            choices: [
              'Extremely well supported',
              'Well supported',
              'Adequately supported',
              'Somewhat supported',
              'Not well supported'
            ]
          },
          {
            type: 'radiogroup',
            name: 'team_integration',
            title: 'How well were you integrated into your team?',
            isRequired: true,
            choices: [
              'Very smoothly - felt part of the team immediately',
              'Smoothly - integrated well within first week',
              'Adequately - took some time but worked out',
              'With difficulty - still working on it',
              'Poorly - struggling to feel integrated'
            ]
          },
          {
            type: 'checkbox',
            name: 'helpful_onboarding_elements',
            title: 'Which onboarding elements were most helpful?',
            description: 'Select all that apply',
            choices: [
              'Welcome packet and materials',
              'Office/workspace tour',
              'Team introductions and meetings',
              'Manager one-on-ones',
              'Company culture presentations',
              'Systems and tools training',
              'Buddy/mentor assignment',
              'Social activities and team lunches',
              'HR policy and benefits overview'
            ],
            hasOther: true
          }
        ]
      },
      {
        name: 'feedback_improvement',
        title: 'Feedback & Suggestions',
        elements: [
          {
            type: 'textarea',
            name: 'missing_information',
            title: 'What information or support was missing from your onboarding?',
            placeholder: 'What would have been helpful to know or receive?',
            rows: 3
          },
          {
            type: 'textarea',
            name: 'improvement_suggestions',
            title: 'What suggestions do you have for improving the onboarding process?',
            placeholder: 'How could we make it better for future new hires?',
            rows: 3
          },
          {
            type: 'rating',
            name: 'likelihood_recommend',
            title: 'Based on your onboarding experience, how likely are you to recommend this company as a great place to work?',
            description: '1 = Not at all likely, 10 = Extremely likely',
            isRequired: true,
            minValue: 1,
            maxValue: 10
          }
        ]
      }
    ]
  }
};

// Exit Interview Template
const EXIT_INTERVIEW_TEMPLATE: SurveyTemplate = {
  id: 'exit-interview',
  title: 'Exit Interview Survey',
  description: 'Comprehensive exit interview to understand reasons for departure and gather insights for organizational improvement.',
  category: 'EXIT',
  tags: ['exit', 'departure', 'retention', 'feedback'],
  targetRole: 'EMPLOYEE',
  estimatedTime: 15,
  questionCount: 22,
  surveyDefinition: {
    title: 'Exit Interview Survey',
    description: 'Your honest feedback helps us improve and create a better workplace for current and future employees.',
    showProgressBar: true,
    showQuestionNumbers: false,
    completedHtml: '<h3>Thank you for your time with us!</h3><p>We appreciate your contributions and wish you the best in your next adventure. Your feedback will help us improve.</p>',
    pages: [
      {
        name: 'departure_details',
        title: 'About Your Departure',
        elements: [
          {
            type: 'radiogroup',
            name: 'primary_reason',
            title: 'What is the primary reason for your departure?',
            isRequired: true,
            choices: [
              'Better compensation/benefits elsewhere',
              'Career advancement opportunities',
              'Work-life balance',
              'Management or leadership issues',
              'Company culture concerns',
              'Lack of growth/development opportunities',
              'Job role not as expected',
              'Relocation',
              'Personal reasons',
              'Other'
            ],
            hasOther: true
          },
          {
            type: 'checkbox',
            name: 'contributing_factors',
            title: 'What other factors contributed to your decision to leave?',
            description: 'Select all that apply',
            choices: [
              'Insufficient recognition/appreciation',
              'Unclear expectations or goals',
              'Lack of autonomy',
              'Poor communication',
              'Workload too heavy',
              'Lack of resources or tools',
              'Limited learning opportunities',
              'Team dynamics',
              'Company direction/strategy',
              'Physical work environment'
            ]
          }
        ]
      },
      {
        name: 'job_satisfaction',
        title: 'Reflection on Your Experience',
        elements: [
          {
            type: 'rating',
            name: 'overall_satisfaction',
            title: 'Overall, how satisfied were you with your job?',
            isRequired: true,
            minValue: 1,
            maxValue: 10
          },
          {
            type: 'matrix',
            name: 'experience_ratings',
            title: 'Please rate your experience with:',
            isRequired: true,
            columns: [
              { value: 1, text: 'Very Dissatisfied' },
              { value: 2, text: 'Dissatisfied' },
              { value: 3, text: 'Neutral' },
              { value: 4, text: 'Satisfied' },
              { value: 5, text: 'Very Satisfied' }
            ],
            rows: [
              { value: 'job_role', text: 'Your job role and responsibilities' },
              { value: 'manager', text: 'Your direct manager' },
              { value: 'team', text: 'Your team and colleagues' },
              { value: 'compensation', text: 'Compensation and benefits' },
              { value: 'development', text: 'Learning and development opportunities' },
              { value: 'work_environment', text: 'Work environment and culture' }
            ]
          }
        ]
      },
      {
        name: 'retention',
        title: 'What Could Have Changed Your Mind?',
        elements: [
          {
            type: 'radiogroup',
            name: 'counteroffer_interest',
            title: 'Would you have been interested in a counteroffer?',
            choices: [
              'Yes, definitely',
              'Yes, possibly',
              'Unlikely',
              'No, my decision was final'
            ]
          },
          {
            type: 'checkbox',
            name: 'retention_factors',
            title: 'What changes might have influenced you to stay?',
            description: 'Select all that apply',
            choices: [
              'Salary increase',
              'Better benefits package',
              'Promotion or role advancement',
              'Different manager or team',
              'More flexible work arrangements',
              'Increased professional development budget',
              'Clear career progression path',
              'Better work-life balance policies',
              'More recognition and appreciation',
              'Improved company culture'
            ],
            hasOther: true
          }
        ]
      },
      {
        name: 'recommendations',
        title: 'Your Recommendations',
        elements: [
          {
            type: 'textarea',
            name: 'liked_most',
            title: 'What did you like most about working here?',
            placeholder: 'What should the company continue doing?',
            rows: 3,
            isRequired: true
          },
          {
            type: 'textarea',
            name: 'improvement_areas',
            title: 'What areas need the most improvement?',
            placeholder: 'What should the company change or improve?',
            rows: 3,
            isRequired: true
          },
          {
            type: 'textarea',
            name: 'advice_leadership',
            title: 'What advice would you give to company leadership?',
            placeholder: 'Strategic suggestions for improvement...',
            rows: 3
          },
          {
            type: 'rating',
            name: 'recommend_company',
            title: 'How likely are you to recommend this company as a good place to work?',
            description: '1 = Not at all likely, 10 = Extremely likely',
            isRequired: true,
            minValue: 1,
            maxValue: 10
          }
        ]
      }
    ]
  }
};

// Wellness Check Template
const WELLNESS_TEMPLATE: SurveyTemplate = {
  id: 'wellness-check',
  title: 'Employee Wellness & Mental Health Check',
  description: 'Confidential survey to assess employee wellbeing, stress levels, and support needs.',
  category: 'WELLNESS',
  tags: ['wellness', 'mental health', 'stress', 'support', 'wellbeing'],
  targetRole: 'ALL',
  estimatedTime: 8,
  questionCount: 15,
  isRecommended: true,
  surveyDefinition: {
    title: 'Wellness Check-In',
    description: 'This confidential survey helps us understand how to better support your wellbeing at work.',
    showProgressBar: true,
    showQuestionNumbers: false,
    completedHtml: '<h3>Thank you for sharing!</h3><p>Your wellbeing matters to us. If you need immediate support, please don\'t hesitate to reach out to HR or use our employee assistance program.</p>',
    pages: [
      {
        name: 'wellbeing_assessment',
        title: 'How Are You Feeling?',
        elements: [
          {
            type: 'rating',
            name: 'overall_wellbeing',
            title: 'How would you rate your overall wellbeing right now?',
            description: '1 = Very poor, 10 = Excellent',
            isRequired: true,
            minValue: 1,
            maxValue: 10
          },
          {
            type: 'rating',
            name: 'stress_level',
            title: 'What is your current stress level?',
            description: '1 = No stress, 10 = Extremely stressed',
            isRequired: true,
            minValue: 1,
            maxValue: 10
          },
          {
            type: 'checkbox',
            name: 'stress_sources',
            title: 'What are your main sources of work-related stress?',
            description: 'Select all that apply',
            choices: [
              'Heavy workload',
              'Tight deadlines',
              'Unclear expectations',
              'Difficult relationships with colleagues',
              'Management pressure',
              'Job security concerns',
              'Technology issues',
              'Work-life balance',
              'Lack of recognition',
              'Career uncertainty'
            ],
            hasOther: true,
            visibleIf: '{stress_level} >= 5'
          }
        ]
      },
      {
        name: 'work_life_balance',
        title: 'Work-Life Balance',
        elements: [
          {
            type: 'rating',
            name: 'work_life_balance',
            title: 'How satisfied are you with your current work-life balance?',
            description: '1 = Very dissatisfied, 10 = Very satisfied',
            isRequired: true,
            minValue: 1,
            maxValue: 10
          },
          {
            type: 'radiogroup',
            name: 'working_hours',
            title: 'How often do you work outside of regular business hours?',
            isRequired: true,
            choices: [
              'Never',
              'Rarely (once a month or less)',
              'Sometimes (2-3 times per month)',
              'Often (weekly)',
              'Very often (multiple times per week)',
              'Daily'
            ]
          },
          {
            type: 'radiogroup',
            name: 'time_off_comfort',
            title: 'How comfortable do you feel taking time off when you need it?',
            isRequired: true,
            choices: [
              'Very comfortable',
              'Somewhat comfortable',
              'Neutral',
              'Somewhat uncomfortable',
              'Very uncomfortable'
            ]
          }
        ]
      },
      {
        name: 'support_resources',
        title: 'Support & Resources',
        elements: [
          {
            type: 'radiogroup',
            name: 'support_awareness',
            title: 'Are you aware of the mental health and wellness resources available to you?',
            choices: [
              'Yes, very aware',
              'Somewhat aware',
              'Not very aware',
              'Not aware at all'
            ]
          },
          {
            type: 'checkbox',
            name: 'helpful_resources',
            title: 'What types of wellness support would be most helpful to you?',
            description: 'Select all that apply',
            choices: [
              'Mental health counseling services',
              'Stress management workshops',
              'Flexible work arrangements',
              'Meditation or mindfulness programs',
              'Fitness and exercise programs',
              'Time management training',
              'Financial wellness resources',
              'Ergonomic workplace setup',
              'Team building and social activities',
              'Manager training on supporting employee wellbeing'
            ],
            hasOther: true
          },
          {
            type: 'textarea',
            name: 'additional_support',
            title: 'What additional support or resources would help improve your wellbeing at work?',
            placeholder: 'Share your ideas for wellness improvements...',
            rows: 3
          }
        ]
      }
    ]
  }
};

export const SURVEY_TEMPLATES: SurveyTemplate[] = [
  ENGAGEMENT_TEMPLATE,
  PULSE_TEMPLATE,
  MANAGER_FEEDBACK_TEMPLATE,
  ONBOARDING_TEMPLATE,
  EXIT_INTERVIEW_TEMPLATE,
  WELLNESS_TEMPLATE
];

export const getTemplatesByCategory = (category: SurveyCategory): SurveyTemplate[] => {
  return SURVEY_TEMPLATES.filter(template => template.category === category);
};

export const getTemplatesByRole = (role: 'MANAGER' | 'EMPLOYEE' | 'ALL'): SurveyTemplate[] => {
  return SURVEY_TEMPLATES.filter(template =>
    !template.targetRole || template.targetRole === role || template.targetRole === 'ALL'
  );
};

export const getRecommendedTemplates = (): SurveyTemplate[] => {
  return SURVEY_TEMPLATES.filter(template => template.isRecommended);
};

export const getTemplateById = (id: string): SurveyTemplate | undefined => {
  return SURVEY_TEMPLATES.find(template => template.id === id);
};
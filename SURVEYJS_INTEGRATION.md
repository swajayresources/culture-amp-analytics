# SurveyJS Integration - Professional Survey Creation Interface

This document provides a comprehensive guide to the SurveyJS integration implemented for the Culture Amp Analytics Dashboard. The integration provides a professional, HR-focused survey creation and management system with advanced features specifically designed for employee experience surveys.

## 🌟 Features Overview

### Core SurveyJS Integration
- **Survey Creator Component**: Professional questionnaire building interface
- **Survey Runner**: Preview and testing with multiple device views
- **Custom Question Types**: Employee survey-specific question components
- **Survey Templates**: Pre-built HR-focused survey templates
- **Conditional Logic**: Advanced branching and skip logic
- **Multi-language Support**: Internationalization preparation

### Employee Survey Specific Features
- **Pre-built Question Libraries**: Engagement, satisfaction, wellness questions
- **Role-based Question Sets**: Different questions for managers vs. individual contributors
- **Anonymous vs. Identified Responses**: Configurable privacy settings
- **Accessibility Compliance**: WCAG 2.1 compliant design
- **Survey Versioning**: Draft management and version history
- **Advanced Analytics**: Performance metrics and accessibility scoring

## 📁 Project Structure

```
src/
├── components/survey/
│   ├── SurveyBuilder.tsx                 # Main entry point (updated)
│   ├── EnhancedSurveyCreator.tsx        # Advanced survey creation interface
│   ├── EnhancedSurveyRunner.tsx         # Survey preview and testing
│   └── SurveyManagement.tsx             # Comprehensive survey management
├── lib/
│   ├── survey-templates.ts              # HR-focused survey templates
│   └── survey-custom-questions.ts       # Custom question types and helpers
└── styles/
    └── survey-theme.css                 # Culture Amp design system styling
```

## 🚀 Quick Start

### Basic Usage

```tsx
import { SurveyBuilder } from '@/components/survey/SurveyBuilder';

function App() {
  return (
    <SurveyBuilder
      userRole="HR_ADMIN"
      organizationId="org-123"
    />
  );
}
```

### Using Individual Components

```tsx
import { EnhancedSurveyCreator } from '@/components/survey/EnhancedSurveyCreator';

function CreateSurvey() {
  const handleSaveSurvey = (survey: Survey) => {
    console.log('Survey saved:', survey);
  };

  return (
    <EnhancedSurveyCreator
      userRole="HR_ADMIN"
      organizationSettings={{
        allowAnonymous: true,
        supportedLanguages: ['en', 'es', 'fr'],
        requireAccessibility: true,
        enableVersioning: true
      }}
      onSave={handleSaveSurvey}
    />
  );
}
```

## 📋 Survey Templates

The system includes 6 comprehensive survey templates designed for common HR use cases:

### 1. Employee Engagement Survey
- **Purpose**: Annual comprehensive engagement measurement
- **Duration**: ~15 minutes
- **Questions**: 25 questions covering satisfaction, culture, management, growth
- **Categories**: Overall satisfaction, work environment, management effectiveness, development

### 2. Pulse Survey - Quick Check-in
- **Purpose**: Monthly team mood and workload assessment
- **Duration**: ~3 minutes
- **Questions**: 8 quick questions
- **Focus**: Current mood, workload, support needs, wins

### 3. 360° Manager Feedback
- **Purpose**: Comprehensive manager effectiveness assessment
- **Duration**: ~10 minutes
- **Questions**: 18 questions
- **Focus**: Leadership qualities, team management, specific feedback

### 4. New Employee Onboarding Experience
- **Purpose**: Evaluate onboarding process for new hires
- **Duration**: ~12 minutes
- **Questions**: 20 questions
- **Focus**: Pre-start experience, first week, integration support

### 5. Exit Interview Survey
- **Purpose**: Understand departure reasons and gather improvement insights
- **Duration**: ~15 minutes
- **Questions**: 22 questions
- **Focus**: Departure reasons, satisfaction reflection, retention factors

### 6. Employee Wellness & Mental Health Check
- **Purpose**: Confidential wellbeing assessment
- **Duration**: ~8 minutes
- **Questions**: 15 questions
- **Focus**: Overall wellbeing, stress levels, work-life balance, support needs

## 🎨 Custom Question Types

### Employee Satisfaction Scale
```tsx
{
  type: 'employee-satisfaction',
  name: 'satisfaction_rating',
  title: 'How satisfied are you with your current role?',
  showEmojis: true,
  minValue: 1,
  maxValue: 10,
  leftLabel: 'Very Dissatisfied',
  rightLabel: 'Very Satisfied'
}
```

### Culture Fit Assessment
```tsx
{
  type: 'culture-fit',
  name: 'culture_alignment',
  title: 'Rate how well you align with our company culture:',
  dimensions: [
    'Values Alignment',
    'Communication Style',
    'Work Approach',
    'Team Integration'
  ]
}
```

### Manager Effectiveness Scale
```tsx
{
  type: 'manager-effectiveness',
  name: 'manager_rating',
  title: 'Rate your manager\'s effectiveness:',
  categories: [
    'Communication',
    'Feedback & Coaching',
    'Goal Setting',
    'Development Support'
  ]
}
```

### Work-Life Balance Wheel
```tsx
{
  type: 'work-life-balance',
  name: 'balance_assessment',
  title: 'Assess your work-life balance:',
  dimensions: [
    'Workload Management',
    'Schedule Flexibility',
    'Time Off Usage',
    'Stress Level'
  ],
  visualStyle: 'wheel'
}
```

## 🔧 Advanced Features

### Survey Versioning and Draft Management
```tsx
// Automatic version saving on changes
const saveVersion = (description: string) => {
  const version = {
    id: Date.now().toString(),
    version: `v${surveyVersions.length + 1}`,
    timestamp: new Date().toISOString(),
    changes: [description],
    surveyData: creator.JSON
  };
  setSurveyVersions(prev => [version, ...prev.slice(0, 9)]);
};
```

### Accessibility Validation
```tsx
// Real-time accessibility scoring
const validateSurvey = (surveyData: SurveyDefinition) => {
  let accessibilityPoints = 100;
  const issues = [];

  surveyData.pages?.forEach((page, pageIndex) => {
    page.elements?.forEach((element, elementIndex) => {
      if (!element.title?.trim()) {
        issues.push(`Question missing title`);
        accessibilityPoints -= 10;
      }

      if (element.type === 'rating' && !element.minRateDescription) {
        issues.push(`Rating scale missing labels`);
        accessibilityPoints -= 5;
      }
    });
  });

  return { score: Math.max(0, accessibilityPoints), issues };
};
```

### Multi-device Testing
```tsx
// Test surveys across different devices
const handlePreview = (deviceType: 'desktop' | 'tablet' | 'mobile') => {
  const model = new Model(surveyData);

  if (deviceType === 'mobile') {
    model.isMobile = true;
    model.pageSizeMode = 'questionPerPage';
  }

  setPreviewModel(model);
};
```

### Test Scenarios
```tsx
// Automated testing with different user personas
const TEST_SCENARIOS = [
  {
    id: 'positive-manager',
    name: 'Satisfied Manager',
    userProfile: { role: 'MANAGER', tenure: 36 },
    responsePattern: 'positive'
  },
  {
    id: 'negative-employee',
    name: 'Dissatisfied New Employee',
    userProfile: { role: 'EMPLOYEE', tenure: 4 },
    responsePattern: 'negative'
  }
];
```

## 🎭 Role-Based Features

### Manager-Specific Questions
```tsx
const MANAGER_QUESTIONS = {
  leadership: [
    {
      name: 'team_engagement',
      type: 'rating',
      title: 'How engaged do you feel your team is?',
      visibleIf: '{user_role} = "MANAGER"'
    }
  ]
};
```

### Individual Contributor Questions
```tsx
const EMPLOYEE_QUESTIONS = {
  individual_contributor: [
    {
      name: 'autonomy_level',
      type: 'rating',
      title: 'How much autonomy do you have in your role?',
      visibleIf: '{user_role} = "EMPLOYEE"'
    }
  ]
};
```

## 🛡️ Privacy and Security

### Anonymous Response Handling
```tsx
const surveyConfig = {
  isAnonymous: true,
  allowMultipleResponses: false,
  requiresApproval: false,
  // Anonymous surveys don't link to user IDs
  metadata: {
    collectIP: false,
    collectUserAgent: false,
    trackingDisabled: true
  }
};
```

### Data Protection
- No personally identifiable information collected in anonymous surveys
- GDPR compliance features
- Configurable data retention policies
- Secure data export/import

## 📊 Analytics and Reporting

### Performance Metrics
- **Load Time**: Survey initialization performance
- **Completion Rate**: Percentage of started surveys completed
- **Average Question Time**: Time spent per question
- **Drop-off Points**: Questions where users abandon surveys
- **Accessibility Score**: WCAG 2.1 compliance rating

### Export Formats
- **JSON**: Complete survey definition with metadata
- **CSV**: Response data for analysis
- **PDF**: Printable survey reports
- **Excel**: Advanced analytics and pivot tables

## 🌍 Multi-language Support

### Language Configuration
```tsx
const organizationSettings = {
  supportedLanguages: ['en', 'es', 'fr', 'de'],
  primaryLanguage: 'en',
  enableRTL: false // For Arabic, Hebrew support
};
```

### Translation Preparation
```tsx
// Survey definition with translation keys
{
  title: '{survey.title}',
  description: '{survey.description}',
  pages: [{
    elements: [{
      title: '{question.satisfaction.title}',
      description: '{question.satisfaction.description}'
    }]
  }]
}
```

## 🔄 Conditional Logic and Branching

### Advanced Skip Logic
```tsx
// Show follow-up questions based on ratings
{
  name: 'satisfaction_details',
  type: 'textarea',
  title: 'What specific areas need improvement?',
  visibleIf: '{overall_satisfaction} <= 6',
  enableIf: '{overall_satisfaction} notempty'
}
```

### Dynamic Question Sets
```tsx
// Role-based question visibility
{
  name: 'management_questions',
  type: 'panel',
  visibleIf: '{user_role} = "MANAGER"',
  elements: [
    // Manager-specific questions
  ]
}
```

## 📱 Responsive Design

### Device-Specific Styling
```css
/* Mobile optimizations */
.survey-mobile .sv_main .sv_q {
  padding: 16px;
  margin-bottom: 16px;
}

.survey-mobile .sv_main .sv_q_rating_item label {
  width: 36px;
  height: 36px;
  font-size: 12px;
}

/* Tablet optimizations */
.survey-tablet .sv_main .sv_q {
  padding: 20px;
}
```

### Accessibility Features
```css
/* High contrast mode */
.survey-high-contrast {
  --ca-primary: #0066CC;
  --ca-background: #FFFFFF;
  --ca-text: #000000;
  --ca-border: #666666;
}

/* Larger touch targets for accessibility */
.survey-accessible input,
.survey-accessible button {
  min-height: 44px;
}
```

## 🚦 Getting Started Checklist

### Setup
- [ ] Install SurveyJS dependencies (already included)
- [ ] Import survey theme CSS
- [ ] Register custom question types
- [ ] Configure organization settings

### Basic Implementation
- [ ] Add SurveyBuilder to your application
- [ ] Configure user roles and permissions
- [ ] Set up survey templates
- [ ] Test survey creation and preview

### Advanced Features
- [ ] Enable versioning and draft management
- [ ] Configure accessibility validation
- [ ] Set up multi-language support
- [ ] Implement analytics and reporting

### Production Readiness
- [ ] Test accessibility compliance
- [ ] Validate mobile responsiveness
- [ ] Set up data export/import
- [ ] Configure privacy settings

## 🔧 Customization

### Custom Branding
```css
/* Override brand colors */
:root {
  --ca-primary: #your-brand-color;
  --ca-secondary: #your-secondary-color;
}
```

### Custom Question Types
```tsx
// Create new question types
export class CustomQuestionType extends Question {
  getType(): string {
    return 'custom-question';
  }

  getTemplate(): string {
    return 'custom-question-template';
  }
}

// Register the question type
Serializer.addClass('custom-question', [], () => new CustomQuestionType(''));
```

## 🐛 Troubleshooting

### Common Issues

#### Survey Creator Not Loading
- Ensure all SurveyJS dependencies are installed
- Check for CSS import errors
- Verify custom question type registration

#### Styling Issues
- Import survey-theme.css after SurveyJS styles
- Check for CSS conflicts with existing styles
- Use CSS specificity or !important if needed

#### Performance Issues
- Limit concurrent survey instances
- Optimize large survey definitions
- Use pagination for long surveys

#### Accessibility Warnings
- Add proper labels to all form elements
- Ensure color contrast meets WCAG 2.1 standards
- Test with screen readers

## 📈 Best Practices

### Survey Design
- Keep surveys focused and concise
- Use clear, jargon-free language
- Provide context for rating scales
- Group related questions together
- Test surveys before deployment

### Technical Implementation
- Always validate survey data
- Implement proper error handling
- Use TypeScript for type safety
- Follow React best practices
- Optimize for performance

### User Experience
- Provide progress indicators
- Save draft responses automatically
- Optimize for mobile devices
- Ensure fast loading times
- Test across browsers and devices

## 🤝 Contributing

To extend the survey system:

1. **Adding New Question Types**: Create new classes extending the Question base class
2. **Custom Templates**: Add new templates to the survey-templates.ts file
3. **Styling Updates**: Modify the survey-theme.css file
4. **Feature Enhancements**: Follow the existing component patterns

## 📝 License

This SurveyJS integration is part of the Culture Amp Analytics Dashboard project. See the main project license for details.

---

## 💡 Tips for Culture Amp-Style Surveys

### Engagement Survey Best Practices
- Start with broad satisfaction questions
- Include culture and values alignment
- Ask about manager effectiveness
- Cover growth and development
- End with open-ended feedback

### Pulse Survey Guidelines
- Keep it under 5 minutes
- Focus on current state, not historical
- Include mood and energy questions
- Ask about immediate support needs
- Allow for quick wins celebration

### Manager Feedback Structure
- Separate leadership from management skills
- Include both strengths and improvement areas
- Ask for specific examples
- Cover communication and support
- Provide actionable feedback format

This comprehensive SurveyJS integration provides a professional, scalable, and user-friendly survey system specifically designed for employee experience and HR use cases, matching the quality and functionality that Culture Amp users would expect.
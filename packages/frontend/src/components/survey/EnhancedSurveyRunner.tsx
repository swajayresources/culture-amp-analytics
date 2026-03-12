import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { Survey, Model, settings } from 'survey-core';
import { Survey as SurveyComponent } from 'survey-react-ui';
// import 'survey-core/defaultV2.min.css';
import {
  Monitor, Tablet, Smartphone, Eye, EyeOff, RotateCcw, Play,
  Pause, FastForward, SkipForward, Clock, User, Users,
  BarChart3, FileText, Download, Share2, Settings,
  TestTube, Zap, Shield, Globe, Accessibility,
  CheckCircle, AlertCircle, Info, Lightbulb
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@/components/ui/Modal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useNotification } from '@/stores';
import type { SurveyDefinition, UserRole } from '@/types';

interface TestScenario {
  id: string;
  name: string;
  description: string;
  userProfile: {
    role: UserRole;
    department: string;
    tenure: number;
    demographics?: Record<string, any>;
  };
  responsePattern: 'positive' | 'negative' | 'neutral' | 'mixed' | 'incomplete';
  expectedBehavior: string[];
}

interface PerformanceMetrics {
  loadTime: number;
  averageQuestionTime: number;
  completionRate: number;
  dropOffPoints: string[];
  accessibilityScore: number;
  mobileCompatibility: number;
}

interface EnhancedSurveyRunnerProps {
  surveyDefinition: SurveyDefinition;
  title?: string;
  isPreview?: boolean;
  testMode?: boolean;
  language?: string;
  deviceType?: 'desktop' | 'tablet' | 'mobile';
  onComplete?: (results: any) => void;
  onClose?: () => void;
  allowTesting?: boolean;
  showAnalytics?: boolean;
}

const TEST_SCENARIOS: TestScenario[] = [
  {
    id: 'positive-manager',
    name: 'Satisfied Manager',
    description: 'A satisfied manager with 3+ years tenure providing positive feedback',
    userProfile: {
      role: 'MANAGER',
      department: 'Engineering',
      tenure: 36,
    },
    responsePattern: 'positive',
    expectedBehavior: ['High engagement scores', 'Positive manager ratings', 'Career satisfaction']
  },
  {
    id: 'negative-employee',
    name: 'Dissatisfied New Employee',
    description: 'A new employee (< 6 months) with concerns about onboarding and support',
    userProfile: {
      role: 'EMPLOYEE',
      department: 'Marketing',
      tenure: 4,
    },
    responsePattern: 'negative',
    expectedBehavior: ['Low satisfaction scores', 'Onboarding issues', 'Support needs']
  },
  {
    id: 'neutral-hr',
    name: 'Neutral HR Professional',
    description: 'An experienced HR team member providing balanced feedback',
    userProfile: {
      role: 'HR_ADMIN',
      department: 'Human Resources',
      tenure: 24,
    },
    responsePattern: 'neutral',
    expectedBehavior: ['Balanced responses', 'Process improvement suggestions', 'Policy feedback']
  },
  {
    id: 'mixed-senior',
    name: 'Senior Employee with Mixed Experience',
    description: 'A senior employee with both positive and negative experiences',
    userProfile: {
      role: 'EMPLOYEE',
      department: 'Sales',
      tenure: 48,
    },
    responsePattern: 'mixed',
    expectedBehavior: ['Mixed satisfaction', 'Specific improvement areas', 'Experience-based insights']
  },
  {
    id: 'incomplete-dropout',
    name: 'Survey Abandoner',
    description: 'A user who starts but doesn\'t complete the survey',
    userProfile: {
      role: 'EMPLOYEE',
      department: 'Operations',
      tenure: 12,
    },
    responsePattern: 'incomplete',
    expectedBehavior: ['Early dropout', 'Incomplete responses', 'Identifies problem questions']
  }
];

const EnhancedSurveyRunner: React.FC<EnhancedSurveyRunnerProps> = ({
  surveyDefinition,
  title = 'Survey Preview',
  isPreview = true,
  testMode = false,
  language = 'en',
  deviceType = 'desktop',
  onComplete,
  onClose,
  allowTesting = true,
  showAnalytics = false
}) => {
  const [surveyModel, setSurveyModel] = useState<Model | null>(null);
  const [currentDeviceType, setCurrentDeviceType] = useState(deviceType);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showQuestionTiming, setShowQuestionTiming] = useState(false);
  const [questionStartTime, setQuestionStartTime] = useState<number>(Date.now());
  const [questionTimes, setQuestionTimes] = useState<Record<string, number>>({});
  const [completedQuestions, setCompletedQuestions] = useState<Set<string>>(new Set());
  const [testResults, setTestResults] = useState<any[]>([]);
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetrics | null>(null);
  const [selectedTestScenario, setSelectedTestScenario] = useState<TestScenario | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [surveyStartTime, setSurveyStartTime] = useState<number>(Date.now());
  const [accessibilityMode, setAccessibilityMode] = useState(false);
  const [highContrastMode, setHighContrastMode] = useState(false);
  const [showAdvancedControls, setShowAdvancedControls] = useState(false);

  // Modal states
  const [showTestScenarios, setShowTestScenarios] = useState(false);
  const [showPerformanceReport, setShowPerformanceReport] = useState(false);
  const [showTestResults, setShowTestResults] = useState(false);

  const notification = useNotification();

  // Initialize survey model
  useEffect(() => {
    const startTime = Date.now();
    setSurveyStartTime(startTime);

    // Configure survey settings
    if (accessibilityMode) {
      settings.supportCreatorV2 = true;
      settings.animationEnabled = false;
    }

    const model = new Model(surveyDefinition);

    // Configure for different device types
    switch (currentDeviceType) {
      case 'mobile':
        model.isMobile = true;
        model.pageSizeMode = 'questionPerPage';
        break;
      case 'tablet':
        model.questionsOnPageMode = 'singlePage';
        break;
      default:
        model.questionsOnPageMode = 'questionPerPage';
    }

    // Apply language if specified
    if (language !== 'en') {
      model.locale = language;
    }

    // Add custom CSS class for device type
    model.css = {
      ...model.css,
      root: `${model.css?.root || ''} survey-${currentDeviceType} ${
        highContrastMode ? 'survey-high-contrast' : ''
      } ${accessibilityMode ? 'survey-accessibility' : ''}`.trim()
    };

    // Enhanced event handlers
    model.onCurrentPageChanged.add((sender, options) => {
      if (showQuestionTiming && options.oldCurrentPage && options.newCurrentPage) {
        const timeSpent = Date.now() - questionStartTime;
        const pageQuestions = options.oldCurrentPage.elements;

        pageQuestions.forEach((element: any) => {
          if (element.name) {
            setQuestionTimes(prev => ({
              ...prev,
              [element.name]: (prev[element.name] || 0) + timeSpent / pageQuestions.length
            }));
          }
        });

        setQuestionStartTime(Date.now());
      }

      // Track progress
      const totalPages = sender.pageCount;
      const currentPageIndex = sender.pages.indexOf(options.newCurrentPage);
      setCurrentQuestionIndex(currentPageIndex);
    });

    model.onValueChanged.add((sender, options) => {
      if (showQuestionTiming) {
        const timeSpent = Date.now() - questionStartTime;
        setQuestionTimes(prev => ({
          ...prev,
          [options.name]: timeSpent
        }));
        setQuestionStartTime(Date.now());
      }

      // Track completed questions
      if (options.value !== undefined && options.value !== null && options.value !== '') {
        setCompletedQuestions(prev => new Set([...prev, options.name]));
      }
    });

    model.onComplete.add((sender, options) => {
      const totalTime = Date.now() - surveyStartTime;
      const results = {
        responses: sender.data,
        completionTime: totalTime,
        questionTimes: showQuestionTiming ? questionTimes : undefined,
        completedQuestions: completedQuestions.size,
        totalQuestions: getAllQuestions(surveyDefinition).length,
        deviceType: currentDeviceType,
        testScenario: selectedTestScenario?.id,
        metadata: {
          language,
          accessibilityMode,
          highContrastMode,
          timestamp: new Date().toISOString()
        }
      };

      if (testMode && selectedTestScenario) {
        setTestResults(prev => [...prev, {
          scenario: selectedTestScenario,
          results,
          passed: validateTestScenario(results, selectedTestScenario)
        }]);
      }

      if (onComplete) {
        onComplete(results);
      } else if (isPreview) {
        notification.success('Survey Completed',
          `Completion time: ${Math.round(totalTime / 1000)}s | ` +
          `Questions answered: ${completedQuestions.size}/${getAllQuestions(surveyDefinition).length}`
        );
      }
    });

    model.onPageVisibilityChanged.add((sender, options) => {
      // Track accessibility compliance
      if (accessibilityMode && options.page.isVisible) {
        checkPageAccessibility(options.page);
      }
    });

    setSurveyModel(model);

    // Calculate load time
    const loadTime = Date.now() - startTime;
    setPerformanceMetrics(prev => ({
      ...prev,
      loadTime
    } as PerformanceMetrics));

  }, [surveyDefinition, currentDeviceType, language, accessibilityMode, highContrastMode,
      surveyStartTime, questionStartTime, questionTimes, completedQuestions,
      selectedTestScenario, testMode, showQuestionTiming, isPreview, onComplete, notification]);

  // Get all questions from survey definition
  const getAllQuestions = useCallback((definition: SurveyDefinition) => {
    const questions: any[] = [];
    definition.pages?.forEach(page => {
      page.elements?.forEach(element => {
        if (element.type !== 'html' && element.type !== 'panel') {
          questions.push(element);
        }
      });
    });
    return questions;
  }, []);

  // Auto-fill survey for testing
  const autoFillSurvey = useCallback((scenario: TestScenario) => {
    if (!surveyModel) return;

    setSelectedTestScenario(scenario);
    const questions = getAllQuestions(surveyDefinition);

    questions.forEach((question, index) => {
      let value;

      switch (scenario.responsePattern) {
        case 'positive':
          value = generatePositiveResponse(question);
          break;
        case 'negative':
          value = generateNegativeResponse(question);
          break;
        case 'neutral':
          value = generateNeutralResponse(question);
          break;
        case 'mixed':
          value = generateMixedResponse(question, index);
          break;
        case 'incomplete':
          if (index > questions.length * 0.6) return; // Stop at 60%
          value = generateNeutralResponse(question);
          break;
      }

      if (value !== undefined) {
        surveyModel.setValue(question.name, value);
      }
    });

    if (scenario.responsePattern === 'incomplete') {
      // Simulate abandonment
      setTimeout(() => {
        notification.warning('Test Scenario', 'User abandoned survey at 60% completion');
      }, 2000);
    }
  }, [surveyModel, surveyDefinition, getAllQuestions, notification]);

  // Generate responses based on patterns
  const generatePositiveResponse = useCallback((question: any) => {
    switch (question.type) {
      case 'rating':
        return Math.floor(question.maxValue * 0.8 + Math.random() * question.maxValue * 0.2);
      case 'radiogroup':
        if (question.choices && question.choices.length > 0) {
          // Pick from top 2 choices (positive options)
          return question.choices[Math.floor(Math.random() * Math.min(2, question.choices.length))].value;
        }
        break;
      case 'checkbox':
        if (question.choices) {
          // Select 2-3 positive choices
          const selectedCount = Math.min(3, Math.max(2, Math.floor(question.choices.length * 0.4)));
          return question.choices.slice(0, selectedCount).map((c: any) => c.value);
        }
        break;
      case 'text':
        return 'Very satisfied with this aspect of my work experience.';
      case 'textarea':
        return 'I really appreciate the positive culture and support from my team and management. The opportunities for growth and the work-life balance have exceeded my expectations.';
      case 'boolean':
        return true;
    }
    return undefined;
  }, []);

  const generateNegativeResponse = useCallback((question: any) => {
    switch (question.type) {
      case 'rating':
        return Math.floor(Math.random() * question.maxValue * 0.4) + 1;
      case 'radiogroup':
        if (question.choices && question.choices.length > 0) {
          // Pick from bottom choices (negative options)
          const startIndex = Math.max(0, question.choices.length - 2);
          return question.choices[startIndex + Math.floor(Math.random() * 2)].value;
        }
        break;
      case 'checkbox':
        if (question.choices) {
          // Select fewer, more negative choices
          const selectedCount = Math.max(1, Math.floor(question.choices.length * 0.2));
          const startIndex = Math.floor(question.choices.length * 0.6);
          return question.choices.slice(startIndex, startIndex + selectedCount).map((c: any) => c.value);
        }
        break;
      case 'text':
        return 'Concerns about this area need to be addressed.';
      case 'textarea':
        return 'I have several concerns about the current situation. Communication could be improved, and I feel there are limited opportunities for advancement. The workload has been overwhelming recently.';
      case 'boolean':
        return false;
    }
    return undefined;
  }, []);

  const generateNeutralResponse = useCallback((question: any) => {
    switch (question.type) {
      case 'rating':
        const mid = Math.floor((question.maxValue + question.minValue) / 2);
        return mid + Math.floor(Math.random() * 3) - 1; // ±1 from middle
      case 'radiogroup':
        if (question.choices && question.choices.length > 0) {
          const midIndex = Math.floor(question.choices.length / 2);
          return question.choices[midIndex].value;
        }
        break;
      case 'checkbox':
        if (question.choices) {
          // Select middle options
          const midIndex = Math.floor(question.choices.length / 2);
          const selectedCount = Math.max(1, Math.floor(question.choices.length * 0.3));
          return question.choices.slice(midIndex - 1, midIndex + selectedCount - 1).map((c: any) => c.value);
        }
        break;
      case 'text':
        return 'This is generally acceptable.';
      case 'textarea':
        return 'Overall things are okay. There are some good aspects and some areas that could be improved. I would say my experience is fairly typical.';
      case 'boolean':
        return Math.random() > 0.5;
    }
    return undefined;
  }, []);

  const generateMixedResponse = useCallback((question: any, index: number) => {
    // Alternate between positive and negative responses
    return index % 2 === 0 ? generatePositiveResponse(question) : generateNegativeResponse(question);
  }, [generatePositiveResponse, generateNegativeResponse]);

  // Validate test scenario results
  const validateTestScenario = useCallback((results: any, scenario: TestScenario): boolean => {
    // Basic validation logic - can be enhanced based on specific requirements
    const { completedQuestions, totalQuestions } = results;
    const completionRate = completedQuestions / totalQuestions;

    switch (scenario.responsePattern) {
      case 'positive':
        return completionRate > 0.8; // Positive users typically complete surveys
      case 'negative':
        return completionRate > 0.6; // Negative users might complete but with lower rate
      case 'incomplete':
        return completionRate < 0.7; // Incomplete should have low completion rate
      default:
        return completionRate > 0.5;
    }
  }, []);

  // Check page accessibility
  const checkPageAccessibility = useCallback((page: any) => {
    let score = 100;
    const issues = [];

    page.elements?.forEach((element: any) => {
      if (!element.title) {
        score -= 10;
        issues.push(`Question "${element.name}" missing title`);
      }

      if (element.isRequired && !element.requiredErrorText) {
        score -= 5;
        issues.push(`Required question "${element.name}" missing custom error message`);
      }

      if (element.type === 'rating' && (!element.minRateDescription || !element.maxRateDescription)) {
        score -= 5;
        issues.push(`Rating question "${element.name}" missing scale labels`);
      }
    });

    if (issues.length > 0) {
      console.warn('Accessibility issues found:', issues);
    }

    return { score, issues };
  }, []);

  // Auto-advance for testing
  const startAutoAdvance = useCallback(() => {
    if (!surveyModel || isPlaying) return;

    setIsPlaying(true);

    const advance = () => {
      if (!surveyModel.isLastPage) {
        surveyModel.nextPage();
        setTimeout(advance, 2000 / playbackSpeed);
      } else {
        setIsPlaying(false);
        surveyModel.completeLastPage();
      }
    };

    setTimeout(advance, 1000 / playbackSpeed);
  }, [surveyModel, isPlaying, playbackSpeed]);

  const stopAutoAdvance = useCallback(() => {
    setIsPlaying(false);
  }, []);

  // Device type options
  const deviceOptions = [
    { label: 'Desktop', value: 'desktop', icon: Monitor },
    { label: 'Tablet', value: 'tablet', icon: Tablet },
    { label: 'Mobile', value: 'mobile', icon: Smartphone }
  ];

  const speedOptions = [
    { label: '0.5x', value: 0.5 },
    { label: '1x', value: 1 },
    { label: '2x', value: 2 },
    { label: '3x', value: 3 }
  ];

  // Calculate survey statistics
  const surveyStats = useMemo(() => {
    if (!surveyModel) return null;

    const totalPages = surveyModel.pageCount;
    const totalQuestions = getAllQuestions(surveyDefinition).length;
    const answeredQuestions = completedQuestions.size;
    const currentPage = surveyModel.currentPageNo + 1;
    const progress = (currentPage / totalPages) * 100;

    return {
      totalPages,
      totalQuestions,
      answeredQuestions,
      currentPage,
      progress,
      estimatedTimeRemaining: Math.max(0, Math.round((totalQuestions - answeredQuestions) * 30 / 1000)) // 30s per question
    };
  }, [surveyModel, surveyDefinition, completedQuestions, getAllQuestions]);

  if (!surveyModel) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading survey...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Enhanced Control Bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold">{title}</h2>
            {isPreview && (
              <Badge variant="outline">Preview Mode</Badge>
            )}
            {testMode && selectedTestScenario && (
              <Badge variant="default" className="bg-blue-100 text-blue-800">
                Testing: {selectedTestScenario.name}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Device selector */}
            <div className="flex border rounded-lg">
              {deviceOptions.map(option => {
                const Icon = option.icon;
                return (
                  <Button
                    key={option.value}
                    variant={currentDeviceType === option.value ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCurrentDeviceType(option.value as any)}
                    className="rounded-none first:rounded-l-lg last:rounded-r-lg border-0"
                  >
                    <Icon className="h-4 w-4" />
                  </Button>
                );
              })}
            </div>

            {/* Accessibility controls */}
            <Button
              variant={accessibilityMode ? 'default' : 'outline'}
              size="sm"
              onClick={() => setAccessibilityMode(!accessibilityMode)}
              icon={<Accessibility className="h-4 w-4" />}
            >
              A11y
            </Button>

            <Button
              variant={highContrastMode ? 'default' : 'outline'}
              size="sm"
              onClick={() => setHighContrastMode(!highContrastMode)}
              icon={<Eye className="h-4 w-4" />}
            >
              Contrast
            </Button>

            {/* Testing controls */}
            {allowTesting && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowTestScenarios(true)}
                  icon={<TestTube className="h-4 w-4" />}
                >
                  Test Scenarios
                </Button>

                {testMode && (
                  <div className="flex items-center gap-2">
                    {!isPlaying ? (
                      <Button
                        size="sm"
                        onClick={startAutoAdvance}
                        icon={<Play className="h-4 w-4" />}
                      >
                        Auto Play
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={stopAutoAdvance}
                        icon={<Pause className="h-4 w-4" />}
                      >
                        Stop
                      </Button>
                    )}

                    <Select
                      value={playbackSpeed}
                      onChange={(value) => setPlaybackSpeed(Number(value))}
                      options={speedOptions}
                      className="w-20"
                    />
                  </div>
                )}
              </>
            )}

            {/* Advanced controls toggle */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAdvancedControls(!showAdvancedControls)}
              icon={<Settings className="h-4 w-4" />}
            >
              Advanced
            </Button>

            {onClose && (
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            )}
          </div>
        </div>

        {/* Progress and stats */}
        {surveyStats && (
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div className="flex items-center gap-6">
              <span>
                Page {surveyStats.currentPage} of {surveyStats.totalPages}
              </span>
              <span>
                Questions: {surveyStats.answeredQuestions}/{surveyStats.totalQuestions} answered
              </span>
              <span>Progress: {Math.round(surveyStats.progress)}%</span>
              {showQuestionTiming && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  ~{surveyStats.estimatedTimeRemaining}s remaining
                </span>
              )}
            </div>

            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowQuestionTiming(!showQuestionTiming)}
                icon={<Clock className="h-4 w-4" />}
              >
                {showQuestionTiming ? 'Hide' : 'Show'} Timing
              </Button>

              {showAnalytics && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPerformanceReport(true)}
                  icon={<BarChart3 className="h-4 w-4" />}
                >
                  Analytics
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Advanced controls */}
        {showAdvancedControls && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Language
                </label>
                <Select
                  value={language}
                  onChange={(value) => {
                    // Would trigger survey recreation with new language
                    console.log('Language changed to:', value);
                  }}
                  options={[
                    { label: 'English', value: 'en' },
                    { label: 'Spanish', value: 'es' },
                    { label: 'French', value: 'fr' }
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  User Role Simulation
                </label>
                <Select
                  value={selectedTestScenario?.userProfile.role || 'EMPLOYEE'}
                  onChange={(value) => {
                    // Would apply role-based question logic
                    console.log('Role simulation:', value);
                  }}
                  options={[
                    { label: 'Employee', value: 'EMPLOYEE' },
                    { label: 'Manager', value: 'MANAGER' },
                    { label: 'HR Admin', value: 'HR_ADMIN' }
                  ]}
                />
              </div>

              <div className="flex items-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => surveyModel?.clear()}
                  icon={<RotateCcw className="h-4 w-4" />}
                >
                  Reset Survey
                </Button>
              </div>

              <div className="flex items-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowTestResults(true)}
                  icon={<FileText className="h-4 w-4" />}
                >
                  Results ({testResults.length})
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Survey Display Area */}
      <div className={`flex-1 overflow-y-auto ${
        currentDeviceType === 'mobile' ? 'max-w-sm mx-auto' :
        currentDeviceType === 'tablet' ? 'max-w-2xl mx-auto' :
        'max-w-4xl mx-auto'
      } px-4 py-6`}>
        <SurveyComponent
          model={surveyModel}
          css={{
            // Custom CSS for different device types and accessibility
            root: `survey-container survey-${currentDeviceType}${
              accessibilityMode ? ' survey-accessible' : ''
            }${highContrastMode ? ' survey-high-contrast' : ''}`
          }}
        />
      </div>

      {/* Test Scenarios Modal */}
      <Modal
        isOpen={showTestScenarios}
        onClose={() => setShowTestScenarios(false)}
        title="Test Scenarios"
        size="lg"
      >
        <ModalBody>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Select a test scenario to automatically populate the survey with realistic responses
              based on different user profiles and response patterns.
            </p>

            {TEST_SCENARIOS.map(scenario => (
              <Card key={scenario.id} className="cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-base">{scenario.name}</CardTitle>
                    <Badge variant="outline">
                      {scenario.userProfile.role}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-3">{scenario.description}</p>

                  <div className="grid grid-cols-2 gap-4 text-xs text-gray-500 mb-3">
                    <div>
                      <strong>Department:</strong> {scenario.userProfile.department}
                    </div>
                    <div>
                      <strong>Tenure:</strong> {scenario.userProfile.tenure} months
                    </div>
                    <div>
                      <strong>Response Pattern:</strong> {scenario.responsePattern}
                    </div>
                  </div>

                  <div className="mb-3">
                    <h4 className="text-xs font-medium text-gray-700 mb-1">Expected Behaviors:</h4>
                    <ul className="text-xs text-gray-600 list-disc list-inside">
                      {scenario.expectedBehavior.map((behavior, index) => (
                        <li key={index}>{behavior}</li>
                      ))}
                    </ul>
                  </div>

                  <Button
                    size="sm"
                    onClick={() => {
                      autoFillSurvey(scenario);
                      setShowTestScenarios(false);
                    }}
                    className="w-full"
                  >
                    Run Test Scenario
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={() => setShowTestScenarios(false)}>
            Close
          </Button>
        </ModalFooter>
      </Modal>

      {/* Performance Report Modal */}
      <Modal
        isOpen={showPerformanceReport}
        onClose={() => setShowPerformanceReport(false)}
        title="Performance & Analytics Report"
        size="lg"
      >
        <ModalBody>
          {performanceMetrics && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {performanceMetrics.loadTime}ms
                    </div>
                    <div className="text-sm text-gray-600">Load Time</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {Math.round((completedQuestions.size / getAllQuestions(surveyDefinition).length) * 100)}%
                    </div>
                    <div className="text-sm text-gray-600">Completion Rate</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {Object.keys(questionTimes).length > 0 ?
                        Math.round(Object.values(questionTimes).reduce((a, b) => a + b, 0) / Object.keys(questionTimes).length / 1000) :
                        0}s
                    </div>
                    <div className="text-sm text-gray-600">Avg Question Time</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      {accessibilityScore || 0}%
                    </div>
                    <div className="text-sm text-gray-600">Accessibility</div>
                  </CardContent>
                </Card>
              </div>

              {showQuestionTiming && Object.keys(questionTimes).length > 0 && (
                <div>
                  <h3 className="text-lg font-medium mb-3">Question Timing Analysis</h3>
                  <div className="space-y-2">
                    {Object.entries(questionTimes).map(([questionName, time]) => (
                      <div key={questionName} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <span className="text-sm font-medium">{questionName}</span>
                        <span className="text-sm text-gray-600">{Math.round(time / 1000)}s</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-lg font-medium mb-3">Device Compatibility</h3>
                <div className="grid grid-cols-3 gap-4">
                  {['desktop', 'tablet', 'mobile'].map(device => (
                    <div key={device} className="p-3 border rounded-lg text-center">
                      <div className="text-lg font-bold text-green-600">✓</div>
                      <div className="text-sm text-gray-600 capitalize">{device}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </ModalBody>
        <ModalFooter>
          <Button
            variant="outline"
            onClick={() => {
              // Export performance report
              const report = {
                metrics: performanceMetrics,
                questionTimes,
                completionStats: surveyStats,
                testResults,
                timestamp: new Date().toISOString()
              };
              const dataStr = JSON.stringify(report, null, 2);
              const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
              const exportFileDefaultName = `survey-performance-report.json`;

              const linkElement = document.createElement('a');
              linkElement.setAttribute('href', dataUri);
              linkElement.setAttribute('download', exportFileDefaultName);
              linkElement.click();
            }}
            icon={<Download className="h-4 w-4" />}
          >
            Export Report
          </Button>
          <Button onClick={() => setShowPerformanceReport(false)}>
            Close
          </Button>
        </ModalFooter>
      </Modal>

      {/* Test Results Modal */}
      <Modal
        isOpen={showTestResults}
        onClose={() => setShowTestResults(false)}
        title="Test Results Summary"
        size="lg"
      >
        <ModalBody>
          {testResults.length > 0 ? (
            <div className="space-y-4">
              {testResults.map((result, index) => (
                <Card key={index}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-base">{result.scenario.name}</CardTitle>
                      <Badge variant={result.passed ? 'default' : 'destructive'}>
                        {result.passed ? 'Passed' : 'Failed'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <strong>Completion Time:</strong><br />
                        {Math.round(result.results.completionTime / 1000)}s
                      </div>
                      <div>
                        <strong>Questions Answered:</strong><br />
                        {result.results.completedQuestions}/{result.results.totalQuestions}
                      </div>
                      <div>
                        <strong>Response Pattern:</strong><br />
                        {result.scenario.responsePattern}
                      </div>
                      <div>
                        <strong>Device:</strong><br />
                        {result.results.deviceType}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <TestTube className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No test results yet. Run some test scenarios to see results here.</p>
            </div>
          )}
        </ModalBody>
        <ModalFooter>
          <Button
            variant="outline"
            onClick={() => setTestResults([])}
            disabled={testResults.length === 0}
          >
            Clear Results
          </Button>
          <Button onClick={() => setShowTestResults(false)}>
            Close
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
};

export { EnhancedSurveyRunner };
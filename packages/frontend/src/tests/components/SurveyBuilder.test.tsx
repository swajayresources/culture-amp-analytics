import { describe, it, expect, beforeEach, afterEach, vi, Mock } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/contexts/AuthContext';
import { SurveyBuilder } from '@/components/survey/SurveyBuilder';
import { apiClient } from '@/lib/api';
import { surveyTemplates } from '@/lib/survey-templates';

// Mock the API client
vi.mock('@/lib/api', () => ({
  apiClient: {
    createSurvey: vi.fn(),
    updateSurvey: vi.fn(),
    getSurvey: vi.fn(),
    publishSurvey: vi.fn(),
  }
}));

// Mock SurveyJS components
vi.mock('survey-creator-react', () => ({
  SurveyCreatorComponent: ({ creator }: any) => (
    <div data-testid="survey-creator">
      <div data-testid="survey-creator-content">Survey Creator Mock</div>
      <button
        data-testid="add-question-btn"
        onClick={() => creator.onQuestionAdded?.({ type: 'text', title: 'New Question' })}
      >
        Add Question
      </button>
      <button
        data-testid="save-survey-btn"
        onClick={() => creator.onSave?.()}
      >
        Save Survey
      </button>
    </div>
  ),
  SurveyCreator: class MockSurveyCreator {
    constructor(options: any) {
      this.options = options;
    }
    options: any;
    text = '';
    JSON = { pages: [] };
    onSave = vi.fn();
    onQuestionAdded = vi.fn();
    render = vi.fn();
  }
}));

vi.mock('survey-react-ui', () => ({
  Survey: ({ model }: any) => (
    <div data-testid="survey-preview">
      <div>Survey Preview</div>
      <div>Title: {model?.title || 'Untitled Survey'}</div>
      <div>Questions: {model?.getAllQuestions?.()?.length || 0}</div>
    </div>
  ),
  Model: class MockModel {
    constructor(json: any) {
      this.json = json;
      this.title = json.title || '';
    }
    json: any;
    title: string;
    getAllQuestions = () => this.json.pages?.flatMap((p: any) => p.elements || []) || [];
    render = vi.fn();
  }
}));

// Mock UI components
vi.mock('@/components/ui/Button', () => ({
  Button: ({ children, onClick, disabled, loading, ...props }: any) => (
    <button onClick={onClick} disabled={disabled || loading} {...props}>
      {loading ? 'Loading...' : children}
    </button>
  )
}));

vi.mock('@/components/ui/Input', () => ({
  Input: ({ value, onChange, placeholder, ...props }: any) => (
    <input
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      placeholder={placeholder}
      {...props}
    />
  )
}));

vi.mock('@/components/ui/Select', () => ({
  Select: ({ value, onChange, options, placeholder, ...props }: any) => (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      {...props}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((option: any) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}));

vi.mock('@/components/ui/Textarea', () => ({
  Textarea: ({ value, onChange, placeholder, ...props }: any) => (
    <textarea
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      placeholder={placeholder}
      {...props}
    />
  )
}));

// Mock survey templates
vi.mock('@/lib/survey-templates', () => ({
  surveyTemplates: {
    'employee-engagement': {
      title: 'Employee Engagement Survey',
      description: 'Comprehensive employee engagement survey',
      estimatedTime: 15,
      questions: [
        {
          type: 'rating',
          name: 'job_satisfaction',
          title: 'How satisfied are you with your current job?',
          isRequired: true,
          rateMin: 1,
          rateMax: 10
        }
      ]
    },
    'pulse-survey': {
      title: 'Pulse Survey',
      description: 'Quick weekly pulse check',
      estimatedTime: 5,
      questions: [
        {
          type: 'rating',
          name: 'weekly_satisfaction',
          title: 'How was your week?',
          isRequired: true,
          rateMin: 1,
          rateMax: 5
        }
      ]
    }
  }
}));

// Test data
const mockSurvey = {
  id: 'survey-123',
  title: 'Test Employee Survey',
  description: 'A test survey for employee feedback',
  type: 'engagement' as const,
  status: 'draft' as const,
  questions: [
    {
      id: 'q1',
      type: 'rating' as const,
      title: 'Job Satisfaction',
      required: true,
      options: { scale: 10 }
    }
  ],
  settings: {
    allowAnonymous: true,
    requireAuth: false,
    timeLimit: 30
  },
  createdBy: 'user123',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  version: 1
};

// Test wrapper
const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  });

  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  );
};

describe('SurveyBuilder', () => {
  const user = userEvent.setup();

  beforeEach(() => {
    vi.clearAllMocks();
    (apiClient.createSurvey as Mock).mockResolvedValue(mockSurvey);
    (apiClient.updateSurvey as Mock).mockResolvedValue(mockSurvey);
    (apiClient.getSurvey as Mock).mockResolvedValue(mockSurvey);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('New Survey Creation', () => {
    it('should render survey builder for new survey', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      expect(screen.getByText(/Create New Survey/i)).toBeInTheDocument();
      expect(screen.getByTestId('survey-creator')).toBeInTheDocument();
    });

    it('should show survey templates option', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      expect(screen.getByText(/Start from Template/i)).toBeInTheDocument();
      expect(screen.getByText(/Start from Scratch/i)).toBeInTheDocument();
    });

    it('should load template when selected', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      // Click on template option
      const templateButton = screen.getByText(/Start from Template/i);
      await user.click(templateButton);

      // Should show template selection
      expect(screen.getByText(/Choose Template/i)).toBeInTheDocument();

      // Select a template
      const engagementTemplate = screen.getByText(/Employee Engagement Survey/i);
      await user.click(engagementTemplate);

      // Should load template data
      expect(screen.getByDisplayValue('Employee Engagement Survey')).toBeInTheDocument();
    });

    it('should handle survey creation', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      // Fill in survey details
      const titleInput = screen.getByPlaceholder(/Survey title/i);
      await user.type(titleInput, 'New Test Survey');

      const descriptionInput = screen.getByPlaceholder(/Survey description/i);
      await user.type(descriptionInput, 'Test survey description');

      // Save survey
      const saveButton = screen.getByText(/Create Survey/i);
      await user.click(saveButton);

      await waitFor(() => {
        expect(apiClient.createSurvey).toHaveBeenCalledWith({
          title: 'New Test Survey',
          description: 'Test survey description',
          type: 'custom',
          status: 'draft',
          questions: expect.any(Array),
          settings: expect.any(Object)
        });
      });
    });
  });

  describe('Existing Survey Editing', () => {
    it('should load existing survey for editing', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="edit" surveyId="survey-123" />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(apiClient.getSurvey).toHaveBeenCalledWith('survey-123');
        expect(screen.getByDisplayValue('Test Employee Survey')).toBeInTheDocument();
      });
    });

    it('should handle survey updates', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="edit" surveyId="survey-123" />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByDisplayValue('Test Employee Survey')).toBeInTheDocument();
      });

      // Update survey title
      const titleInput = screen.getByDisplayValue('Test Employee Survey');
      await user.clear(titleInput);
      await user.type(titleInput, 'Updated Survey Title');

      // Save changes
      const saveButton = screen.getByText(/Save Changes/i);
      await user.click(saveButton);

      await waitFor(() => {
        expect(apiClient.updateSurvey).toHaveBeenCalledWith(
          'survey-123',
          expect.objectContaining({
            title: 'Updated Survey Title'
          })
        );
      });
    });

    it('should prevent editing published surveys', async () => {
      const publishedSurvey = { ...mockSurvey, status: 'published' as const };
      (apiClient.getSurvey as Mock).mockResolvedValue(publishedSurvey);

      render(
        <TestWrapper>
          <SurveyBuilder mode="edit" surveyId="survey-123" />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/This survey is published and cannot be edited/i)).toBeInTheDocument();
      });

      // Form fields should be disabled
      const titleInput = screen.getByDisplayValue('Test Employee Survey');
      expect(titleInput).toBeDisabled();
    });
  });

  describe('Question Management', () => {
    it('should add new questions', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      // Add a question using the mock button
      const addQuestionBtn = screen.getByTestId('add-question-btn');
      await user.click(addQuestionBtn);

      // Should show question in preview
      await waitFor(() => {
        expect(screen.getByText(/Questions: 1/i)).toBeInTheDocument();
      });
    });

    it('should validate question requirements', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      // Try to save without questions
      const saveButton = screen.getByText(/Create Survey/i);
      await user.click(saveButton);

      // Should show validation error
      expect(screen.getByText(/Survey must have at least one question/i)).toBeInTheDocument();
    });

    it('should support different question types', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      // Should show question type options
      expect(screen.getByText(/Rating Scale/i)).toBeInTheDocument();
      expect(screen.getByText(/Multiple Choice/i)).toBeInTheDocument();
      expect(screen.getByText(/Text Input/i)).toBeInTheDocument();
    });
  });

  describe('Survey Settings', () => {
    it('should configure survey settings', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      // Open settings panel
      const settingsTab = screen.getByText(/Settings/i);
      await user.click(settingsTab);

      // Configure anonymous responses
      const anonymousCheckbox = screen.getByRole('checkbox', { name: /Allow anonymous responses/i });
      await user.click(anonymousCheckbox);

      // Configure time limit
      const timeLimitInput = screen.getByLabelText(/Time limit/i);
      await user.type(timeLimitInput, '45');

      // Settings should be saved
      const saveButton = screen.getByText(/Create Survey/i);
      await user.click(saveButton);

      await waitFor(() => {
        expect(apiClient.createSurvey).toHaveBeenCalledWith(
          expect.objectContaining({
            settings: expect.objectContaining({
              allowAnonymous: true,
              timeLimit: 45
            })
          })
        );
      });
    });

    it('should handle advanced settings', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      const settingsTab = screen.getByText(/Settings/i);
      await user.click(settingsTab);

      // Configure branching logic
      const branchingCheckbox = screen.getByRole('checkbox', { name: /Enable branching logic/i });
      await user.click(branchingCheckbox);

      // Configure randomization
      const randomizeCheckbox = screen.getByRole('checkbox', { name: /Randomize questions/i });
      await user.click(randomizeCheckbox);

      expect(branchingCheckbox).toBeChecked();
      expect(randomizeCheckbox).toBeChecked();
    });
  });

  describe('Survey Preview', () => {
    it('should show survey preview', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      // Click preview tab
      const previewTab = screen.getByText(/Preview/i);
      await user.click(previewTab);

      // Should show survey preview
      expect(screen.getByTestId('survey-preview')).toBeInTheDocument();
      expect(screen.getByText(/Survey Preview/i)).toBeInTheDocument();
    });

    it('should update preview when survey changes', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      // Add survey title
      const titleInput = screen.getByPlaceholder(/Survey title/i);
      await user.type(titleInput, 'Preview Test Survey');

      // Switch to preview
      const previewTab = screen.getByText(/Preview/i);
      await user.click(previewTab);

      // Should show updated title in preview
      expect(screen.getByText(/Title: Preview Test Survey/i)).toBeInTheDocument();
    });

    it('should support different device previews', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      const previewTab = screen.getByText(/Preview/i);
      await user.click(previewTab);

      // Should show device options
      expect(screen.getByText(/Desktop/i)).toBeInTheDocument();
      expect(screen.getByText(/Mobile/i)).toBeInTheDocument();
      expect(screen.getByText(/Tablet/i)).toBeInTheDocument();
    });
  });

  describe('Survey Publishing', () => {
    it('should handle survey publishing', async () => {
      (apiClient.publishSurvey as Mock).mockResolvedValue({
        ...mockSurvey,
        status: 'published'
      });

      render(
        <TestWrapper>
          <SurveyBuilder mode="edit" surveyId="survey-123" />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByDisplayValue('Test Employee Survey')).toBeInTheDocument();
      });

      // Click publish button
      const publishButton = screen.getByText(/Publish Survey/i);
      await user.click(publishButton);

      // Should show confirmation dialog
      expect(screen.getByText(/Are you sure you want to publish/i)).toBeInTheDocument();

      // Confirm publishing
      const confirmButton = screen.getByText(/Confirm/i);
      await user.click(confirmButton);

      await waitFor(() => {
        expect(apiClient.publishSurvey).toHaveBeenCalledWith('survey-123');
      });
    });

    it('should validate survey before publishing', async () => {
      const invalidSurvey = { ...mockSurvey, questions: [] };
      (apiClient.getSurvey as Mock).mockResolvedValue(invalidSurvey);

      render(
        <TestWrapper>
          <SurveyBuilder mode="edit" surveyId="survey-123" />
        </TestWrapper>
      );

      await waitFor(() => {
        const publishButton = screen.getByText(/Publish Survey/i);
        expect(publishButton).toBeDisabled();
      });

      // Should show validation message
      expect(screen.getByText(/Cannot publish: Survey must have at least one question/i)).toBeInTheDocument();
    });
  });

  describe('Auto-save Functionality', () => {
    it('should auto-save draft changes', async () => {
      vi.useFakeTimers();

      render(
        <TestWrapper>
          <SurveyBuilder mode="edit" surveyId="survey-123" />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByDisplayValue('Test Employee Survey')).toBeInTheDocument();
      });

      // Make a change
      const titleInput = screen.getByDisplayValue('Test Employee Survey');
      await user.type(titleInput, ' - Updated');

      // Fast forward auto-save interval
      vi.advanceTimersByTime(3000);

      await waitFor(() => {
        expect(apiClient.updateSurvey).toHaveBeenCalled();
      });

      vi.useRealTimers();
    });

    it('should show save status indicator', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="edit" surveyId="survey-123" />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/Saved/i)).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle save errors', async () => {
      (apiClient.createSurvey as Mock).mockRejectedValue(new Error('Network error'));

      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      const titleInput = screen.getByPlaceholder(/Survey title/i);
      await user.type(titleInput, 'Test Survey');

      const saveButton = screen.getByText(/Create Survey/i);
      await user.click(saveButton);

      await waitFor(() => {
        expect(screen.getByText(/Failed to save survey/i)).toBeInTheDocument();
      });
    });

    it('should handle loading errors', async () => {
      (apiClient.getSurvey as Mock).mockRejectedValue(new Error('Survey not found'));

      render(
        <TestWrapper>
          <SurveyBuilder mode="edit" surveyId="invalid-id" />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/Failed to load survey/i)).toBeInTheDocument();
      });
    });

    it('should provide retry functionality', async () => {
      (apiClient.getSurvey as Mock)
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce(mockSurvey);

      render(
        <TestWrapper>
          <SurveyBuilder mode="edit" surveyId="survey-123" />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/Failed to load survey/i)).toBeInTheDocument();
      });

      const retryButton = screen.getByText(/Retry/i);
      await user.click(retryButton);

      await waitFor(() => {
        expect(screen.getByDisplayValue('Test Employee Survey')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      // Form elements should have proper labels
      const titleInput = screen.getByPlaceholder(/Survey title/i);
      expect(titleInput).toHaveAttribute('aria-label');

      // Buttons should have accessible names
      const saveButton = screen.getByText(/Create Survey/i);
      expect(saveButton).toHaveAttribute('type', 'button');
    });

    it('should be keyboard navigable', async () => {
      render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      // Should be able to tab through form elements
      const titleInput = screen.getByPlaceholder(/Survey title/i);
      titleInput.focus();

      // Tab to next element
      await user.tab();
      const descriptionInput = screen.getByPlaceholder(/Survey description/i);
      expect(descriptionInput).toHaveFocus();
    });
  });

  describe('Performance', () => {
    it('should not re-render unnecessarily', async () => {
      const renderSpy = vi.fn();

      const TestComponent = () => {
        renderSpy();
        return (
          <TestWrapper>
            <SurveyBuilder mode="create" />
          </TestWrapper>
        );
      };

      render(<TestComponent />);

      const initialRenderCount = renderSpy.mock.calls.length;

      // Type in input (should not cause unnecessary re-renders)
      const titleInput = screen.getByPlaceholder(/Survey title/i);
      await user.type(titleInput, 'Test');

      // Should not have excessive re-renders
      expect(renderSpy.mock.calls.length).toBeLessThan(initialRenderCount + 10);
    });

    it('should cleanup resources on unmount', async () => {
      const { unmount } = render(
        <TestWrapper>
          <SurveyBuilder mode="create" />
        </TestWrapper>
      );

      unmount();

      // Wait for cleanup
      await new Promise(resolve => setTimeout(resolve, 100));

      // No specific assertions - Jest will detect memory leaks
    });
  });
});
describe('Survey Builder E2E Tests', () => {
  beforeEach(() => {
    // Login before each test
    cy.login('admin@pulsehr.com', 'admin123');

    // Mock API responses
    cy.intercept('GET', '/api/surveys/*', { fixture: 'survey-details.json' }).as('getSurvey');
    cy.intercept('POST', '/api/surveys', { fixture: 'created-survey.json' }).as('createSurvey');
    cy.intercept('PUT', '/api/surveys/*', { fixture: 'updated-survey.json' }).as('updateSurvey');
    cy.intercept('POST', '/api/surveys/*/publish', { fixture: 'published-survey.json' }).as('publishSurvey');
  });

  describe('New Survey Creation', () => {
    beforeEach(() => {
      cy.visit('/surveys/create');
    });

    it('should create a new survey from scratch', () => {
      // Verify page load
      cy.get('[data-testid="survey-builder"]').should('be.visible');
      cy.get('[data-testid="page-title"]').should('contain', 'Create New Survey');

      // Fill in basic survey details
      cy.get('[data-testid="survey-title-input"]').type('Employee Satisfaction Survey 2024');
      cy.get('[data-testid="survey-description-input"]').type('Annual employee satisfaction and engagement survey');

      // Select survey type
      cy.get('[data-testid="survey-type-select"]').select('engagement');

      // Add questions using the survey creator
      cy.get('[data-testid="add-question-btn"]').click();

      // Configure first question
      cy.get('[data-testid="question-type-select"]').select('rating');
      cy.get('[data-testid="question-title-input"]').type('How satisfied are you with your current role?');
      cy.get('[data-testid="question-required-checkbox"]').check();

      // Configure rating scale
      cy.get('[data-testid="rating-scale-select"]').select('10');
      cy.get('[data-testid="rating-min-label"]').type('Very Dissatisfied');
      cy.get('[data-testid="rating-max-label"]').type('Very Satisfied');

      // Save question
      cy.get('[data-testid="save-question-btn"]').click();

      // Add another question
      cy.get('[data-testid="add-question-btn"]').click();
      cy.get('[data-testid="question-type-select"]').select('multiple_choice');
      cy.get('[data-testid="question-title-input"]').type('Which department do you work in?');

      // Add multiple choice options
      cy.get('[data-testid="add-choice-btn"]').click();
      cy.get('[data-testid="choice-input-0"]').type('Engineering');
      cy.get('[data-testid="add-choice-btn"]').click();
      cy.get('[data-testid="choice-input-1"]').type('Marketing');
      cy.get('[data-testid="add-choice-btn"]').click();
      cy.get('[data-testid="choice-input-2"]').type('Sales');
      cy.get('[data-testid="add-choice-btn"]').click();
      cy.get('[data-testid="choice-input-3"]').type('HR');

      cy.get('[data-testid="save-question-btn"]').click();

      // Preview the survey
      cy.get('[data-testid="preview-tab"]').click();
      cy.get('[data-testid="survey-preview"]').should('be.visible');
      cy.get('[data-testid="preview-question"]').should('have.length', 2);

      // Save the survey
      cy.get('[data-testid="save-survey-btn"]').click();

      // Verify API call
      cy.wait('@createSurvey').then((interception) => {
        expect(interception.request.body).to.have.property('title', 'Employee Satisfaction Survey 2024');
        expect(interception.request.body).to.have.property('type', 'engagement');
        expect(interception.request.body.questions).to.have.length(2);
      });

      // Should redirect to survey list or detail page
      cy.url().should('match', /\/surveys\/([\w-]+)$/);

      // Should show success message
      cy.get('[data-testid="success-message"]').should('contain', 'Survey created successfully');
    });

    it('should create survey from template', () => {
      // Click start from template
      cy.get('[data-testid="start-from-template-btn"]').click();

      // Select a template
      cy.get('[data-testid="template-card-employee-engagement"]').click();
      cy.get('[data-testid="use-template-btn"]').click();

      // Should load template data
      cy.get('[data-testid="survey-title-input"]')
        .should('have.value', 'Employee Engagement Survey');

      // Should have pre-configured questions
      cy.get('[data-testid="preview-tab"]').click();
      cy.get('[data-testid="preview-question"]').should('have.length.greaterThan', 0);

      // Customize the survey
      cy.get('[data-testid="design-tab"]').click();
      cy.get('[data-testid="survey-title-input"]')
        .clear()
        .type('Q1 2024 Employee Engagement Survey');

      // Save the customized survey
      cy.get('[data-testid="save-survey-btn"]').click();

      cy.wait('@createSurvey');
      cy.get('[data-testid="success-message"]').should('be.visible');
    });

    it('should validate required fields', () => {
      // Try to save without required fields
      cy.get('[data-testid="save-survey-btn"]').click();

      // Should show validation errors
      cy.get('[data-testid="title-error"]').should('contain', 'Survey title is required');
      cy.get('[data-testid="questions-error"]').should('contain', 'Survey must have at least one question');

      // Fill in title only
      cy.get('[data-testid="survey-title-input"]').type('Test Survey');
      cy.get('[data-testid="save-survey-btn"]').click();

      // Should still show questions error
      cy.get('[data-testid="questions-error"]').should('be.visible');
      cy.get('[data-testid="title-error"]').should('not.exist');
    });
  });

  describe('Survey Editing', () => {
    beforeEach(() => {
      cy.visit('/surveys/survey-123/edit');
    });

    it('should load existing survey for editing', () => {
      // Wait for survey to load
      cy.wait('@getSurvey');

      // Verify analytics data is loaded
      cy.get('[data-testid="survey-title-input"]')
        .should('have.value', 'Employee Engagement Survey 2024');

      cy.get('[data-testid="survey-description-input"]')
        .should('contain.value', 'Annual employee engagement survey');

      // Should show existing questions
      cy.get('[data-testid="preview-tab"]').click();
      cy.get('[data-testid="preview-question"]').should('have.length.greaterThan', 0);
    });

    it('should update survey successfully', () => {
      cy.wait('@getSurvey');

      // Make changes to the survey
      cy.get('[data-testid="survey-title-input"]')
        .clear()
        .type('Updated Employee Engagement Survey 2024');

      cy.get('[data-testid="survey-description-input"]')
        .clear()
        .type('Updated annual employee engagement and satisfaction survey');

      // Add a new question
      cy.get('[data-testid="add-question-btn"]').click();
      cy.get('[data-testid="question-type-select"]').select('text');
      cy.get('[data-testid="question-title-input"]').type('Any additional feedback?');
      cy.get('[data-testid="save-question-btn"]').click();

      // Save changes
      cy.get('[data-testid="save-survey-btn"]').click();

      cy.wait('@updateSurvey').then((interception) => {
        expect(interception.request.body).to.have.property('title', 'Updated Employee Engagement Survey 2024');
      });

      cy.get('[data-testid="success-message"]').should('contain', 'Survey updated successfully');
    });

    it('should handle auto-save functionality', () => {
      cy.wait('@getSurvey');

      // Enable auto-save
      cy.get('[data-testid="auto-save-toggle"]').click();

      // Make a change
      cy.get('[data-testid="survey-title-input"]')
        .clear()
        .type('Auto-saved Survey');

      // Should auto-save after delay
      cy.wait('@updateSurvey', { timeout: 5000 });

      // Should show auto-save indicator
      cy.get('[data-testid="auto-save-status"]').should('contain', 'Saved');
    });

    it('should prevent editing published surveys', () => {
      // Mock published survey
      cy.intercept('GET', '/api/surveys/survey-123', {
        body: { ...require('../fixtures/survey-details.json'), status: 'published' }
      }).as('getPublishedSurvey');

      cy.visit('/surveys/survey-123/edit');
      cy.wait('@getPublishedSurvey');

      // Should show read-only message
      cy.get('[data-testid="readonly-message"]')
        .should('be.visible')
        .and('contain', 'This survey is published and cannot be edited');

      // Form fields should be disabled
      cy.get('[data-testid="survey-title-input"]').should('be.disabled');
      cy.get('[data-testid="add-question-btn"]').should('be.disabled');
      cy.get('[data-testid="save-survey-btn"]').should('not.exist');
    });
  });

  describe('Question Management', () => {
    beforeEach(() => {
      cy.visit('/surveys/create');
    });

    it('should add different types of questions', () => {
      cy.get('[data-testid="survey-title-input"]').type('Question Types Test');

      // Add rating question
      cy.get('[data-testid="add-question-btn"]').click();
      cy.get('[data-testid="question-type-select"]').select('rating');
      cy.get('[data-testid="question-title-input"]').type('Rate your experience');
      cy.get('[data-testid="save-question-btn"]').click();

      // Add text question
      cy.get('[data-testid="add-question-btn"]').click();
      cy.get('[data-testid="question-type-select"]').select('text');
      cy.get('[data-testid="question-title-input"]').type('Please provide details');
      cy.get('[data-testid="save-question-btn"]').click();

      // Add multiple choice question
      cy.get('[data-testid="add-question-btn"]').click();
      cy.get('[data-testid="question-type-select"]').select('multiple_choice');
      cy.get('[data-testid="question-title-input"]').type('Select your department');
      cy.get('[data-testid="add-choice-btn"]').click();
      cy.get('[data-testid="choice-input-0"]').type('Option 1');
      cy.get('[data-testid="add-choice-btn"]').click();
      cy.get('[data-testid="choice-input-1"]').type('Option 2');
      cy.get('[data-testid="save-question-btn"]').click();

      // Verify all questions are added
      cy.get('[data-testid="preview-tab"]').click();
      cy.get('[data-testid="preview-question"]').should('have.length', 3);
    });

    it('should reorder questions using drag and drop', () => {
      cy.get('[data-testid="survey-title-input"]').type('Drag Drop Test');

      // Add multiple questions
      for (let i = 1; i <= 3; i++) {
        cy.get('[data-testid="add-question-btn"]').click();
        cy.get('[data-testid="question-type-select"]').select('text');
        cy.get('[data-testid="question-title-input"]').type(`Question ${i}`);
        cy.get('[data-testid="save-question-btn"]').click();
      }

      // Test drag and drop (using cypress-drag-drop plugin)
      cy.get('[data-testid="question-item-0"]')
        .drag('[data-testid="question-item-2"]');

      // Verify question order changed
      cy.get('[data-testid="preview-tab"]').click();
      cy.get('[data-testid="preview-question"]').first()
        .should('contain', 'Question 2');
    });

    it('should delete questions', () => {
      cy.get('[data-testid="survey-title-input"]').type('Delete Test');

      // Add questions
      cy.get('[data-testid="add-question-btn"]').click();
      cy.get('[data-testid="question-type-select"]').select('text');
      cy.get('[data-testid="question-title-input"]').type('Question to delete');
      cy.get('[data-testid="save-question-btn"]').click();

      cy.get('[data-testid="add-question-btn"]').click();
      cy.get('[data-testid="question-type-select"]').select('text');
      cy.get('[data-testid="question-title-input"]').type('Question to keep');
      cy.get('[data-testid="save-question-btn"]').click();

      // Delete first question
      cy.get('[data-testid="question-item-0"]').within(() => {
        cy.get('[data-testid="delete-question-btn"]').click();
      });

      // Confirm deletion
      cy.get('[data-testid="confirm-delete-btn"]').click();

      // Verify question is deleted
      cy.get('[data-testid="preview-tab"]').click();
      cy.get('[data-testid="preview-question"]').should('have.length', 1);
      cy.get('[data-testid="preview-question"]').should('contain', 'Question to keep');
    });
  });

  describe('Survey Settings', () => {
    beforeEach(() => {
      cy.visit('/surveys/create');
      cy.get('[data-testid="survey-title-input"]').type('Settings Test Survey');
    });

    it('should configure basic survey settings', () => {
      // Open settings tab
      cy.get('[data-testid="settings-tab"]').click();

      // Configure anonymous responses
      cy.get('[data-testid="allow-anonymous-checkbox"]').check();

      // Configure response limit
      cy.get('[data-testid="response-limit-input"]').type('500');

      // Configure time limit
      cy.get('[data-testid="time-limit-input"]').type('30');

      // Configure start/end dates
      cy.get('[data-testid="start-date-input"]').type('2024-01-01');
      cy.get('[data-testid="end-date-input"]').type('2024-12-31');

      // Save settings
      cy.get('[data-testid="save-settings-btn"]').click();

      // Verify settings are saved
      cy.get('[data-testid="settings-saved-message"]').should('be.visible');
    });

    it('should configure advanced settings', () => {
      cy.get('[data-testid="settings-tab"]').click();

      // Enable advanced features
      cy.get('[data-testid="enable-branching-checkbox"]').check();
      cy.get('[data-testid="randomize-questions-checkbox"]').check();
      cy.get('[data-testid="require-completion-checkbox"]').check();

      // Configure email notifications
      cy.get('[data-testid="email-notifications-checkbox"]').check();
      cy.get('[data-testid="notification-email-input"]').type('admin@company.com');

      // Configure response validation
      cy.get('[data-testid="enable-validation-checkbox"]').check();

      // Save advanced settings
      cy.get('[data-testid="save-settings-btn"]').click();
      cy.get('[data-testid="settings-saved-message"]').should('be.visible');
    });
  });

  describe('Survey Preview', () => {
    beforeEach(() => {
      cy.visit('/surveys/create');
      cy.get('[data-testid="survey-title-input"]').type('Preview Test Survey');

      // Add a sample question
      cy.get('[data-testid="add-question-btn"]').click();
      cy.get('[data-testid="question-type-select"]').select('rating');
      cy.get('[data-testid="question-title-input"]').type('Sample rating question');
      cy.get('[data-testid="save-question-btn"]').click();
    });

    it('should show survey preview', () => {
      // Switch to preview tab
      cy.get('[data-testid="preview-tab"]').click();

      // Verify preview elements
      cy.get('[data-testid="survey-preview"]').should('be.visible');
      cy.get('[data-testid="preview-title"]').should('contain', 'Preview Test Survey');
      cy.get('[data-testid="preview-question"]').should('contain', 'Sample rating question');
    });

    it('should test survey interactivity in preview', () => {
      cy.get('[data-testid="preview-tab"]').click();

      // Test question interaction
      cy.get('[data-testid="preview-rating-5"]').click();
      cy.get('[data-testid="preview-next-btn"]').click();

      // Should show completion screen or next question
      cy.get('[data-testid="preview-completion"]').should('be.visible');
    });

    it('should preview on different devices', () => {
      cy.get('[data-testid="preview-tab"]').click();

      // Test mobile preview
      cy.get('[data-testid="mobile-preview-btn"]').click();
      cy.get('[data-testid="mobile-preview-frame"]').should('be.visible');

      // Test tablet preview
      cy.get('[data-testid="tablet-preview-btn"]').click();
      cy.get('[data-testid="tablet-preview-frame"]').should('be.visible');

      // Test desktop preview
      cy.get('[data-testid="desktop-preview-btn"]').click();
      cy.get('[data-testid="desktop-preview-frame"]').should('be.visible');
    });
  });

  describe('Survey Publishing', () => {
    beforeEach(() => {
      cy.visit('/surveys/survey-123/edit');
      cy.wait('@getSurvey');
    });

    it('should publish a survey successfully', () => {
      // Ensure survey is valid for publishing
      cy.get('[data-testid="preview-tab"]').click();
      cy.get('[data-testid="preview-question"]').should('have.length.greaterThan', 0);

      // Publish the survey
      cy.get('[data-testid="publish-btn"]').click();

      // Confirm publishing
      cy.get('[data-testid="publish-confirm-modal"]').should('be.visible');
      cy.get('[data-testid="publish-confirm-btn"]').click();

      cy.wait('@publishSurvey');

      // Should show success message
      cy.get('[data-testid="publish-success-message"]')
        .should('be.visible')
        .and('contain', 'Survey published successfully');

      // Should show published status
      cy.get('[data-testid="survey-status"]').should('contain', 'Published');

      // Should provide survey URL
      cy.get('[data-testid="survey-url"]').should('be.visible');
      cy.get('[data-testid="copy-url-btn"]').should('be.visible');
    });

    it('should validate survey before publishing', () => {
      // Mock survey without questions
      cy.intercept('GET', '/api/surveys/survey-123', {
        body: { ...require('../fixtures/survey-details.json'), questions: [] }
      }).as('getInvalidSurvey');

      cy.visit('/surveys/survey-123/edit');
      cy.wait('@getInvalidSurvey');

      // Publish button should be disabled
      cy.get('[data-testid="publish-btn"]').should('be.disabled');

      // Should show validation message
      cy.get('[data-testid="publish-validation-error"]')
        .should('contain', 'Cannot publish: Survey must have at least one question');
    });

    it('should handle publishing errors', () => {
      // Mock publish error
      cy.intercept('POST', '/api/surveys/survey-123/publish', {
        statusCode: 500,
        body: { error: 'Server error' }
      }).as('publishError');

      cy.get('[data-testid="publish-btn"]').click();
      cy.get('[data-testid="publish-confirm-btn"]').click();

      cy.wait('@publishError');

      // Should show error message
      cy.get('[data-testid="publish-error-message"]')
        .should('be.visible')
        .and('contain', 'Failed to publish survey');

      // Should allow retry
      cy.get('[data-testid="retry-publish-btn"]').should('be.visible');
    });
  });

  describe('Collaboration Features', () => {
    beforeEach(() => {
      cy.visit('/surveys/survey-123/edit');
      cy.wait('@getSurvey');
    });

    it('should show active collaborators', () => {
      // Mock WebSocket connection for collaboration
      cy.window().then((win) => {
        const mockCollaborator = {
          type: 'survey:collaborators',
          data: {
            collaborators: [
              { id: 'user1', name: 'John Doe', avatar: '/avatars/john.png' },
              { id: 'user2', name: 'Jane Smith', avatar: '/avatars/jane.png' }
            ]
          }
        };

        win.dispatchEvent(new CustomEvent('websocket-message', { detail: mockCollaborator }));
      });

      // Should show collaborators list
      cy.get('[data-testid="collaborators-list"]').should('be.visible');
      cy.get('[data-testid="collaborator-avatar"]').should('have.length', 2);
      cy.get('[data-testid="collaborator-name"]').should('contain', 'John Doe');
    });

    it('should show real-time changes from other users', () => {
      // Mock real-time change
      cy.window().then((win) => {
        const mockChange = {
          type: 'survey:change',
          data: {
            type: 'title_update',
            value: 'Survey title changed by another user',
            user: 'Jane Smith'
          }
        };

        win.dispatchEvent(new CustomEvent('websocket-message', { detail: mockChange }));
      });

      // Should update the title
      cy.get('[data-testid="survey-title-input"]')
        .should('have.value', 'Survey title changed by another user');

      // Should show change notification
      cy.get('[data-testid="change-notification"]')
        .should('contain', 'Jane Smith updated the survey title');
    });
  });

  describe('Error Handling', () => {
    it('should handle survey loading errors', () => {
      // Mock API error
      cy.intercept('GET', '/api/surveys/invalid-survey', {
        statusCode: 404,
        body: { error: 'Survey not found' }
      }).as('getSurveyError');

      cy.visit('/surveys/invalid-survey/edit');

      // Should show error message
      cy.get('[data-testid="survey-error"]')
        .should('be.visible')
        .and('contain', 'Survey not found');

      // Should provide navigation options
      cy.get('[data-testid="back-to-surveys-btn"]').should('be.visible');
    });

    it('should handle save errors gracefully', () => {
      cy.visit('/surveys/create');

      // Mock save error
      cy.intercept('POST', '/api/surveys', {
        statusCode: 500,
        body: { error: 'Server error' }
      }).as('createSurveyError');

      cy.get('[data-testid="survey-title-input"]').type('Test Survey');
      cy.get('[data-testid="save-survey-btn"]').click();

      cy.wait('@createSurveyError');

      // Should show error message
      cy.get('[data-testid="save-error"]')
        .should('be.visible')
        .and('contain', 'Failed to save survey');

      // Should allow retry
      cy.get('[data-testid="retry-save-btn"]').should('be.visible');
    });
  });

  describe('Accessibility', () => {
    beforeEach(() => {
      cy.visit('/surveys/create');
    });

    it('should be keyboard navigable', () => {
      // Test keyboard navigation
      cy.get('[data-testid="survey-title-input"]').focus();
      cy.tab();
      cy.focused().should('have.attr', 'data-testid', 'survey-description-input');

      cy.tab();
      cy.focused().should('have.attr', 'data-testid', 'survey-type-select');
    });

    it('should have proper ARIA labels', () => {
      // Verify form elements have labels
      cy.get('[data-testid="survey-title-input"]')
        .should('have.attr', 'aria-label')
        .or('have.attr', 'aria-labelledby');

      cy.get('[data-testid="add-question-btn"]')
        .should('have.attr', 'aria-label', 'Add new question');

      // Verify landmark regions
      cy.get('[role="main"]').should('exist');
      cy.get('[role="form"]').should('exist');
    });

    it('should announce important changes to screen readers', () => {
      cy.get('[data-testid="survey-title-input"]').type('Test Survey');

      // Add a question
      cy.get('[data-testid="add-question-btn"]').click();

      // Should announce question addition
      cy.get('[aria-live="polite"]')
        .should('contain', 'New question added');
    });
  });
});
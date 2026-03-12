/// <reference types="cypress" />

// Custom command for login
Cypress.Commands.add('login', (email: string, password: string) => {
  cy.session([email, password], () => {
    // Mock authentication API
    cy.intercept('POST', '/api/auth/login', {
      statusCode: 200,
      body: {
        token: 'mock-jwt-token',
        user: {
          id: 'user123',
          email: email,
          firstName: 'Test',
          lastName: 'User',
          role: email.includes('admin') ? 'admin' : 'employee',
          department: 'Engineering',
          location: 'New York',
          permissions: [
            { resource: 'surveys', actions: ['read', 'write', 'delete'] },
            { resource: 'analytics', actions: ['read', 'export'] }
          ]
        },
        expiresIn: 3600
      }
    }).as('login');

    cy.visit('/login');

    // Fill login form
    cy.get('[data-testid="email-input"]').type(email);
    cy.get('[data-testid="password-input"]').type(password);
    cy.get('[data-testid="login-button"]').click();

    cy.wait('@login');

    // Verify successful login
    cy.url().should('not.include', '/login');
    cy.window().its('localStorage').invoke('getItem', 'auth_token').should('exist');
  });
});

// Custom command for logout
Cypress.Commands.add('logout', () => {
  cy.intercept('POST', '/api/auth/logout', { statusCode: 200 }).as('logout');

  cy.get('[data-testid="user-menu"]').click();
  cy.get('[data-testid="logout-button"]').click();

  cy.wait('@logout');
  cy.url().should('include', '/login');
});

// Custom command to create a test survey
Cypress.Commands.add('createTestSurvey', (surveyData: any) => {
  const defaultSurvey = {
    title: 'Test Survey',
    description: 'A test survey created by Cypress',
    type: 'engagement',
    questions: [
      {
        type: 'rating',
        title: 'How satisfied are you?',
        required: true,
        options: { scale: 10 }
      }
    ],
    settings: {
      allowAnonymous: true,
      timeLimit: 30
    }
  };

  const survey = { ...defaultSurvey, ...surveyData };

  cy.intercept('POST', '/api/surveys', {
    statusCode: 201,
    body: {
      id: 'test-survey-123',
      ...survey,
      createdAt: new Date().toISOString(),
      status: 'draft',
      version: 1
    }
  }).as('createTestSurvey');

  return cy.request({
    method: 'POST',
    url: '/api/surveys',
    body: survey,
    headers: {
      'Authorization': 'Bearer mock-jwt-token'
    }
  });
});

// Custom command to wait for charts to load
Cypress.Commands.add('waitForCharts', () => {
  // Wait for chart containers to be present
  cy.get('[data-testid*="chart"]', { timeout: 10000 }).should('be.visible');

  // Wait for chart loading indicators to disappear
  cy.get('[data-testid="chart-loading"]').should('not.exist');

  // Wait for chart data to be rendered
  cy.get('[data-testid*="chart-data"]').should('exist');
});

// Custom command to check accessibility
Cypress.Commands.add('checkA11y', (selector?: string, options?: any) => {
  // This would integrate with cypress-axe plugin
  cy.injectAxe();
  cy.checkA11y(selector, options);
});

// Custom command to simulate WebSocket messages
Cypress.Commands.add('sendWebSocketMessage', (message: any) => {
  cy.window().then((win) => {
    const event = new CustomEvent('websocket-message', { detail: message });
    win.dispatchEvent(event);
  });
});

// Custom command to set up API mocks
Cypress.Commands.add('setupAPIMocks', () => {
  // Mock common API endpoints
  cy.intercept('GET', '/api/health', { status: 'ok' }).as('healthCheck');

  // Mock user profile
  cy.intercept('GET', '/api/auth/profile', {
    id: 'user123',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    role: 'admin',
    department: 'Engineering'
  }).as('getProfile');

  // Mock surveys list
  cy.intercept('GET', '/api/surveys*', {
    surveys: [],
    total: 0,
    page: 1,
    limit: 10
  }).as('getSurveys');
});

// Custom command for visual regression testing
Cypress.Commands.add('compareSnapshot', (name: string, options?: any) => {
  cy.screenshot(name, options);
  // This would integrate with a visual regression tool like Percy or Chromatic
});

// Custom command to test responsive design
Cypress.Commands.add('testResponsive', (callback: () => void) => {
  // Test mobile
  cy.viewport('iphone-x');
  callback();

  // Test tablet
  cy.viewport('ipad-2');
  callback();

  // Test desktop
  cy.viewport(1920, 1080);
  callback();
});

// Custom command to fill survey form
Cypress.Commands.add('fillSurveyForm', (surveyData: any) => {
  if (surveyData.title) {
    cy.get('[data-testid="survey-title-input"]').clear().type(surveyData.title);
  }

  if (surveyData.description) {
    cy.get('[data-testid="survey-description-input"]').clear().type(surveyData.description);
  }

  if (surveyData.type) {
    cy.get('[data-testid="survey-type-select"]').select(surveyData.type);
  }

  // Add questions if provided
  if (surveyData.questions) {
    surveyData.questions.forEach((question: any, index: number) => {
      cy.get('[data-testid="add-question-btn"]').click();

      cy.get('[data-testid="question-type-select"]').select(question.type);
      cy.get('[data-testid="question-title-input"]').type(question.title);

      if (question.required) {
        cy.get('[data-testid="question-required-checkbox"]').check();
      }

      // Handle different question types
      if (question.type === 'multiple_choice' && question.choices) {
        question.choices.forEach((choice: string, choiceIndex: number) => {
          cy.get('[data-testid="add-choice-btn"]').click();
          cy.get(`[data-testid="choice-input-${choiceIndex}"]`).type(choice);
        });
      }

      if (question.type === 'rating' && question.scale) {
        cy.get('[data-testid="rating-scale-select"]').select(question.scale.toString());
      }

      cy.get('[data-testid="save-question-btn"]').click();
    });
  }
});

// Custom command to interact with charts
Cypress.Commands.add('interactWithChart', (chartSelector: string, interaction: string) => {
  cy.get(chartSelector).within(() => {
    switch (interaction) {
      case 'hover':
        cy.get('[data-testid="chart-data-point"]').first().trigger('mouseover');
        break;
      case 'click':
        cy.get('[data-testid="chart-data-point"]').first().click();
        break;
      case 'zoom':
        cy.get('[data-testid="chart-container"]').trigger('wheel', { deltaY: -100 });
        break;
    }
  });
});

// Custom command to wait for animations
Cypress.Commands.add('waitForAnimations', () => {
  // Wait for CSS animations and transitions to complete
  cy.wait(500); // Adjust based on your animation durations

  // Wait for any loading animations to complete
  cy.get('[data-testid*="loading"]').should('not.exist');
  cy.get('[data-testid*="spinner"]').should('not.exist');
});

// Custom command to test form validation
Cypress.Commands.add('testFormValidation', (formSelector: string, validationTests: any[]) => {
  validationTests.forEach((test) => {
    cy.get(formSelector).within(() => {
      // Clear existing values
      if (test.field) {
        cy.get(`[data-testid="${test.field}"]`).clear();
      }

      // Enter invalid value if provided
      if (test.invalidValue) {
        cy.get(`[data-testid="${test.field}"]`).type(test.invalidValue);
      }

      // Submit form
      cy.get('[data-testid*="submit"]').click();

      // Check for error message
      if (test.errorMessage) {
        cy.get(`[data-testid="${test.field}-error"]`).should('contain', test.errorMessage);
      }

      // Enter valid value
      if (test.validValue) {
        cy.get(`[data-testid="${test.field}"]`).clear().type(test.validValue);
      }
    });
  });
});

// Custom command to mock WebSocket connection
Cypress.Commands.add('mockWebSocket', (url: string) => {
  cy.window().then((win) => {
    // Mock WebSocket constructor
    const mockWebSocket = {
      readyState: WebSocket.OPEN,
      send: cy.stub(),
      close: cy.stub(),
      addEventListener: cy.stub(),
      removeEventListener: cy.stub(),
      onopen: null,
      onclose: null,
      onmessage: null,
      onerror: null
    };

    // Override WebSocket constructor
    win.WebSocket = function(url: string) {
      return mockWebSocket;
    } as any;

    // Add WebSocket constants
    win.WebSocket.CONNECTING = 0;
    win.WebSocket.OPEN = 1;
    win.WebSocket.CLOSING = 2;
    win.WebSocket.CLOSED = 3;

    return mockWebSocket;
  });
});

// Custom command to generate test data
Cypress.Commands.add('generateTestData', (type: string, options?: any) => {
  const generators = {
    user: () => ({
      id: `user-${Date.now()}`,
      email: `test${Date.now()}@example.com`,
      firstName: 'Test',
      lastName: 'User',
      department: 'Engineering',
      role: 'employee'
    }),

    survey: () => ({
      id: `survey-${Date.now()}`,
      title: `Test Survey ${Date.now()}`,
      description: 'Generated test survey',
      type: 'engagement',
      status: 'draft',
      questions: [
        {
          id: 'q1',
          type: 'rating',
          title: 'Test rating question',
          required: true
        }
      ]
    }),

    analyticsData: () => ({
      totalResponses: Math.floor(Math.random() * 1000) + 500,
      avgEngagement: Math.round((Math.random() * 3 + 7) * 10) / 10,
      avgSentiment: Math.round(Math.random() * 100) / 100,
      responseRate: Math.round((Math.random() * 0.3 + 0.6) * 100) / 100,
      departmentPerformance: [
        {
          department: 'Engineering',
          engagement: Math.round((Math.random() * 2 + 7) * 10) / 10,
          responses: Math.floor(Math.random() * 200) + 100
        }
      ]
    })
  };

  const generator = generators[type as keyof typeof generators];
  return generator ? { ...generator(), ...options } : {};
});

// Type declarations for custom commands
declare global {
  namespace Cypress {
    interface Chainable {
      login(email: string, password: string): Chainable<void>
      logout(): Chainable<void>
      createTestSurvey(surveyData?: any): Chainable<any>
      waitForCharts(): Chainable<void>
      checkA11y(selector?: string, options?: any): Chainable<void>
      sendWebSocketMessage(message: any): Chainable<void>
      setupAPIMocks(): Chainable<void>
      compareSnapshot(name: string, options?: any): Chainable<void>
      testResponsive(callback: () => void): Chainable<void>
      fillSurveyForm(surveyData: any): Chainable<void>
      interactWithChart(chartSelector: string, interaction: string): Chainable<void>
      waitForAnimations(): Chainable<void>
      testFormValidation(formSelector: string, validationTests: any[]): Chainable<void>
      mockWebSocket(url: string): Chainable<any>
      generateTestData(type: string, options?: any): Chainable<any>
    }
  }
}

export {};
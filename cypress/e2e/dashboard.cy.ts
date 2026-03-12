describe('Analytics Dashboard E2E Tests', () => {
  beforeEach(() => {
    // Login before each test
    cy.login('admin@cultureamp.com', 'admin123');

    // Mock API responses for consistent testing
    cy.intercept('GET', '/api/analytics*', { fixture: 'analytics-data.json' }).as('getAnalytics');
    cy.intercept('GET', '/api/analytics/engagement-trend*', { fixture: 'engagement-trend.json' }).as('getEngagementTrend');
    cy.intercept('GET', '/api/analytics/sentiment*', { fixture: 'sentiment-data.json' }).as('getSentiment');
    cy.intercept('GET', '/api/analytics/response-rates*', { fixture: 'response-rates.json' }).as('getResponseRates');

    cy.visit('/dashboard');
  });

  describe('Dashboard Loading and Navigation', () => {
    it('should load the analytics dashboard successfully', () => {
      // Verify page title and main elements
      cy.get('[data-testid="page-title"]').should('contain', 'Analytics Dashboard');

      // Verify API calls were made
      cy.wait('@getAnalytics');
      cy.wait('@getEngagementTrend');
      cy.wait('@getSentiment');
      cy.wait('@getResponseRates');

      // Verify key dashboard sections are present
      cy.get('[data-testid="executive-summary"]').should('be.visible');
      cy.get('[data-testid="kpi-widgets"]').should('be.visible');
      cy.get('[data-testid="engagement-chart"]').should('be.visible');
      cy.get('[data-testid="response-rates-chart"]').should('be.visible');
    });

    it('should display loading states during data fetch', () => {
      // Simulate slow API response
      cy.intercept('GET', '/api/analytics*', { fixture: 'analytics-data.json', delay: 2000 }).as('getAnalyticsDelay');

      cy.visit('/dashboard');

      // Verify loading states
      cy.get('[data-testid="loading-spinner"]').should('be.visible');
      cy.get('[data-testid="skeleton-loader"]').should('exist');

      // Wait for data to load
      cy.wait('@getAnalyticsDelay');

      // Verify loading states are gone
      cy.get('[data-testid="loading-spinner"]').should('not.exist');
      cy.get('[data-testid="skeleton-loader"]').should('not.exist');
    });

    it('should handle navigation between dashboard sections', () => {
      // Test navigation tabs/sections
      cy.get('[data-testid="nav-overview"]').click();
      cy.url().should('include', '#overview');

      cy.get('[data-testid="nav-detailed"]').click();
      cy.url().should('include', '#detailed');

      cy.get('[data-testid="nav-segmentation"]').click();
      cy.url().should('include', '#segmentation');
    });
  });

  describe('KPI Widgets and Executive Summary', () => {
    it('should display key performance indicators', () => {
      // Verify KPI widgets are displayed with correct values
      cy.get('[data-testid="kpi-total-responses"]')
        .should('be.visible')
        .and('contain', '1,250'); // From fixture

      cy.get('[data-testid="kpi-avg-engagement"]')
        .should('be.visible')
        .and('contain', '7.4');

      cy.get('[data-testid="kpi-response-rate"]')
        .should('be.visible')
        .and('contain', '74%');

      cy.get('[data-testid="kpi-completion-rate"]')
        .should('be.visible')
        .and('contain', '82%');
    });

    it('should show trend indicators on KPIs', () => {
      // Verify trend indicators
      cy.get('[data-testid="kpi-avg-engagement"]')
        .find('[data-testid="trend-up"]')
        .should('be.visible');

      cy.get('[data-testid="kpi-response-rate"]')
        .find('[data-testid="trend-percentage"]')
        .should('contain', '+2.3%');
    });

    it('should display executive summary insights', () => {
      cy.get('[data-testid="executive-summary"]').within(() => {
        // Verify summary cards are present
        cy.get('[data-testid="insight-card"]').should('have.length.greaterThan', 0);

        // Verify insight types
        cy.get('[data-testid="insight-positive"]').should('exist');
        cy.get('[data-testid="insight-priority-high"]').should('exist');

        // Verify recommendations section
        cy.get('[data-testid="recommendations"]').should('be.visible');
      });
    });
  });

  describe('Interactive Charts', () => {
    it('should render engagement trend chart with data', () => {
      cy.get('[data-testid="engagement-chart"]').within(() => {
        // Verify chart elements
        cy.get('[data-testid="line-chart"]').should('be.visible');
        cy.get('[data-testid="chart-tooltip"]').should('exist');
        cy.get('[data-testid="chart-legend"]').should('be.visible');

        // Test chart interaction
        cy.get('[data-testid="chart-data-point"]').first().trigger('mouseover');
        cy.get('[data-testid="tooltip-content"]').should('be.visible');
      });
    });

    it('should allow chart customization', () => {
      cy.get('[data-testid="engagement-chart"]').within(() => {
        // Test view mode switching
        cy.get('[data-testid="chart-view-selector"]').select('area');
        cy.get('[data-testid="area-chart"]').should('be.visible');

        // Test time range selection
        cy.get('[data-testid="time-range-selector"]').select('90d');

        // Verify API call with new parameters
        cy.wait('@getEngagementTrend').its('request.url').should('include', 'timeRange');
      });
    });

    it('should display response rates by department', () => {
      cy.get('[data-testid="response-rates-chart"]').within(() => {
        // Verify bar chart
        cy.get('[data-testid="bar-chart"]').should('be.visible');

        // Verify department data
        cy.get('[data-testid="chart-bar"]').should('have.length.greaterThan', 0);

        // Test bar click interaction
        cy.get('[data-testid="chart-bar"]').first().click();

        // Should show department details
        cy.get('[data-testid="department-modal"]').should('be.visible');
      });
    });

    it('should show sentiment analysis visualization', () => {
      cy.get('[data-testid="sentiment-chart"]').within(() => {
        // Test different chart views
        cy.get('[data-testid="chart-view-pie"]').click();
        cy.get('[data-testid="pie-chart"]').should('be.visible');

        cy.get('[data-testid="chart-view-bar"]').click();
        cy.get('[data-testid="bar-chart"]').should('be.visible');

        // Verify sentiment distribution
        cy.get('[data-testid="sentiment-positive"]').should('contain', '65%');
        cy.get('[data-testid="sentiment-neutral"]').should('contain', '25%');
        cy.get('[data-testid="sentiment-negative"]').should('contain', '10%');
      });
    });
  });

  describe('Filtering and Time Range Selection', () => {
    it('should filter data by time range', () => {
      // Test different time ranges
      cy.get('[data-testid="time-range-selector"]').select('7d');
      cy.wait('@getAnalytics');

      cy.get('[data-testid="time-range-selector"]').select('30d');
      cy.wait('@getAnalytics');

      cy.get('[data-testid="time-range-selector"]').select('90d');
      cy.wait('@getAnalytics');

      // Verify charts update with new data
      cy.get('[data-testid="engagement-chart"]').should('contain', 'Last 90 days');
    });

    it('should filter by department', () => {
      // Test department filtering
      cy.get('[data-testid="department-filter"]').select('Engineering');

      cy.wait('@getAnalytics').its('request.url').should('include', 'department=Engineering');

      // Verify dashboard updates
      cy.get('[data-testid="filter-indicator"]').should('contain', 'Engineering');
    });

    it('should apply multiple filters simultaneously', () => {
      // Apply time range filter
      cy.get('[data-testid="time-range-selector"]').select('30d');

      // Apply department filter
      cy.get('[data-testid="department-filter"]').select('Marketing');

      // Apply survey type filter
      cy.get('[data-testid="survey-type-filter"]').select('engagement');

      // Verify all filters are applied
      cy.wait('@getAnalytics').its('request.url')
        .should('include', 'timeRange')
        .and('include', 'department=Marketing')
        .and('include', 'surveyType=engagement');

      // Verify filter indicators
      cy.get('[data-testid="active-filters"]').within(() => {
        cy.contains('Last 30 days').should('exist');
        cy.contains('Marketing').should('exist');
        cy.contains('Engagement').should('exist');
      });
    });

    it('should clear filters', () => {
      // Apply filters
      cy.get('[data-testid="department-filter"]').select('Engineering');
      cy.get('[data-testid="survey-type-filter"]').select('pulse');

      // Clear all filters
      cy.get('[data-testid="clear-filters-btn"]').click();

      // Verify filters are cleared
      cy.get('[data-testid="department-filter"]').should('have.value', '');
      cy.get('[data-testid="survey-type-filter"]').should('have.value', '');

      // Verify API call without filters
      cy.wait('@getAnalytics').its('request.url').should('not.include', 'department');
    });
  });

  describe('Real-time Features', () => {
    it('should display real-time connection status', () => {
      // Verify WebSocket connection indicator
      cy.get('[data-testid="realtime-status"]')
        .should('be.visible')
        .and('contain', 'Connected');

      cy.get('[data-testid="realtime-indicator"]')
        .should('have.class', 'status-connected');
    });

    it('should handle real-time data updates', () => {
      // Mock WebSocket message
      cy.window().then((win) => {
        const mockUpdate = {
          type: 'analytics:update',
          data: {
            totalResponses: 1255, // Updated value
            timestamp: new Date().toISOString()
          }
        };

        // Simulate WebSocket message
        win.dispatchEvent(new CustomEvent('websocket-message', { detail: mockUpdate }));
      });

      // Verify UI updates
      cy.get('[data-testid="kpi-total-responses"]')
        .should('contain', '1,255');

      // Verify update timestamp
      cy.get('[data-testid="last-updated"]')
        .should('contain', 'just now');
    });

    it('should handle connection loss gracefully', () => {
      // Simulate connection loss
      cy.window().then((win) => {
        win.dispatchEvent(new CustomEvent('websocket-disconnect'));
      });

      // Verify disconnected state
      cy.get('[data-testid="realtime-status"]')
        .should('contain', 'Disconnected');

      cy.get('[data-testid="realtime-indicator"]')
        .should('have.class', 'status-disconnected');

      // Should show retry button
      cy.get('[data-testid="reconnect-btn"]').should('be.visible');
    });
  });

  describe('Data Export', () => {
    it('should export analytics data as CSV', () => {
      // Mock export API
      cy.intercept('GET', '/api/analytics/export*', { fixture: 'export-data.csv' }).as('exportData');

      // Click export button
      cy.get('[data-testid="export-btn"]').click();

      // Select CSV format
      cy.get('[data-testid="export-csv"]').click();

      // Verify export API call
      cy.wait('@exportData').its('request.url').should('include', 'format=csv');

      // Verify download initiated (file would be downloaded in real browser)
      cy.get('[data-testid="export-success"]').should('contain', 'Download started');
    });

    it('should export with current filters applied', () => {
      // Apply filters
      cy.get('[data-testid="department-filter"]').select('Engineering');
      cy.get('[data-testid="time-range-selector"]').select('30d');

      // Mock export API
      cy.intercept('GET', '/api/analytics/export*').as('exportWithFilters');

      // Export data
      cy.get('[data-testid="export-btn"]').click();
      cy.get('[data-testid="export-xlsx"]').click();

      // Verify export includes filters
      cy.wait('@exportWithFilters').its('request.url')
        .should('include', 'department=Engineering')
        .and('include', 'format=xlsx');
    });
  });

  describe('Error Handling', () => {
    it('should handle API errors gracefully', () => {
      // Mock API error
      cy.intercept('GET', '/api/analytics*', { statusCode: 500, body: 'Server Error' }).as('getAnalyticsError');

      cy.visit('/dashboard');

      // Verify error state
      cy.get('[data-testid="error-message"]')
        .should('be.visible')
        .and('contain', 'Failed to load analytics data');

      // Verify retry button
      cy.get('[data-testid="retry-btn"]').should('be.visible');
    });

    it('should retry failed requests', () => {
      // Mock initial error then success
      cy.intercept('GET', '/api/analytics*', { statusCode: 500 }).as('getAnalyticsError');

      cy.visit('/dashboard');

      // Click retry
      cy.get('[data-testid="retry-btn"]').click();

      // Mock successful retry
      cy.intercept('GET', '/api/analytics*', { fixture: 'analytics-data.json' }).as('getAnalyticsRetry');

      // Verify retry attempt
      cy.wait('@getAnalyticsRetry');

      // Verify success state
      cy.get('[data-testid="executive-summary"]').should('be.visible');
    });

    it('should handle partial data loading failures', () => {
      // Mock one failing endpoint
      cy.intercept('GET', '/api/analytics/sentiment*', { statusCode: 500 }).as('getSentimentError');

      cy.visit('/dashboard');

      // Other sections should load successfully
      cy.get('[data-testid="executive-summary"]').should('be.visible');
      cy.get('[data-testid="engagement-chart"]').should('be.visible');

      // Failed section should show error state
      cy.get('[data-testid="sentiment-chart"]').within(() => {
        cy.get('[data-testid="error-message"]').should('contain', 'Failed to load sentiment data');
        cy.get('[data-testid="retry-btn"]').should('be.visible');
      });
    });
  });

  describe('Responsive Design', () => {
    it('should adapt to mobile viewport', () => {
      cy.viewport('iphone-x');

      // Mobile navigation should be visible
      cy.get('[data-testid="mobile-nav-toggle"]').should('be.visible');

      // Desktop navigation should be hidden
      cy.get('[data-testid="desktop-nav"]').should('not.be.visible');

      // Charts should adapt to mobile layout
      cy.get('[data-testid="engagement-chart"]').should('have.class', 'mobile-chart');

      // KPIs should stack vertically
      cy.get('[data-testid="kpi-widgets"]').should('have.class', 'mobile-stack');
    });

    it('should work on tablet viewport', () => {
      cy.viewport('ipad-2');

      // Tablet-specific layout
      cy.get('[data-testid="tablet-layout"]').should('be.visible');

      // Charts should maintain good proportions
      cy.get('[data-testid="chart-container"]').should('have.class', 'tablet-responsive');
    });
  });

  describe('Performance', () => {
    it('should load within acceptable time limits', () => {
      const startTime = Date.now();

      cy.visit('/dashboard');
      cy.wait('@getAnalytics');

      cy.then(() => {
        const loadTime = Date.now() - startTime;
        expect(loadTime).to.be.lessThan(5000); // Should load within 5 seconds
      });
    });

    it('should handle large datasets efficiently', () => {
      // Mock large dataset
      cy.intercept('GET', '/api/analytics*', { fixture: 'large-analytics-data.json' }).as('getLargeData');

      cy.visit('/dashboard');
      cy.wait('@getLargeData');

      // Charts should still render without performance issues
      cy.get('[data-testid="engagement-chart"]').should('be.visible');
      cy.get('[data-testid="response-rates-chart"]').should('be.visible');

      // Should use pagination or virtualization for large lists
      cy.get('[data-testid="department-list"]').within(() => {
        cy.get('[data-testid="pagination"]').should('exist');
      });
    });
  });

  describe('Accessibility', () => {
    it('should be keyboard navigable', () => {
      // Test keyboard navigation through interactive elements
      cy.get('body').tab();
      cy.focused().should('have.attr', 'data-testid', 'time-range-selector');

      cy.tab();
      cy.focused().should('have.attr', 'data-testid', 'department-filter');

      cy.tab();
      cy.focused().should('have.attr', 'data-testid', 'export-btn');
    });

    it('should have proper ARIA labels and roles', () => {
      // Verify main landmarks
      cy.get('[role="main"]').should('exist');
      cy.get('[role="navigation"]').should('exist');

      // Verify form controls have labels
      cy.get('[data-testid="time-range-selector"]')
        .should('have.attr', 'aria-label');

      // Verify charts have descriptions
      cy.get('[data-testid="engagement-chart"]')
        .should('have.attr', 'aria-label')
        .and('contain', 'Engagement trend chart');
    });

    it('should provide screen reader announcements', () => {
      // Mock screen reader announcements
      cy.get('[data-testid="sr-announcements"]').should('exist');

      // Test filter change announcement
      cy.get('[data-testid="department-filter"]').select('Engineering');

      cy.get('[data-testid="sr-announcements"]')
        .should('contain', 'Filtered by Engineering department');
    });
  });
});
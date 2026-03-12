# Contributing Guide

Welcome to the Culture Amp Analytics Dashboard project! This guide will help you understand our development process and coding standards.

## Development Setup

### Prerequisites
- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- Docker 24+ (optional)

### Local Development
```bash
# Clone the repository
git clone https://github.com/your-username/culture-amp-analytics-dashboard
cd culture-amp-analytics-dashboard

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
cp packages/frontend/.env.example packages/frontend/.env

# Start development servers
npm run dev
```

## Code Standards

### TypeScript
- Use strict TypeScript configuration
- Prefer interfaces over types for object shapes
- Use proper generic constraints
- Document complex types with TSDoc comments

### React
- Use functional components with hooks
- Implement proper error boundaries
- Use React.memo() for performance optimization
- Follow React Query patterns for server state

### Node.js
- Use ES modules (import/export)
- Implement proper error handling
- Use Prisma for database operations
- Follow REST API conventions

## Testing Requirements

### Coverage Expectations
- Minimum 80% code coverage
- 100% coverage for critical business logic
- All new features must include tests

### Testing Best Practices
```bash
# Run tests before committing
npm run test
npm run test:coverage

# E2E tests for critical flows
npm run test:e2e
```

## Git Workflow

### Branch Naming
- `feature/` - New features
- `bugfix/` - Bug fixes
- `hotfix/` - Critical production fixes
- `docs/` - Documentation updates

### Commit Messages
Follow conventional commit format:
```
feat: add survey template functionality
fix: resolve authentication timeout issue
docs: update API documentation
test: add integration tests for analytics
```

### Pull Request Process
1. Create feature branch from `main`
2. Implement changes with tests
3. Run linting and tests locally
4. Create PR with descriptive title and description
5. Address review feedback
6. Merge after approval

## Database Changes

### Schema Migrations
```bash
# Create migration
npx prisma migrate dev --name add-survey-templates

# Reset database (development only)
npx prisma migrate reset
```

### Seed Data
Update `prisma/seed.ts` when adding new features that require sample data.

## Performance Guidelines

### Frontend Performance
- Use React.lazy() for code splitting
- Implement virtualization for large lists
- Optimize images and assets
- Monitor bundle size

### Backend Performance
- Use database indexes for frequently queried fields
- Implement caching for expensive operations
- Use background jobs for time-consuming tasks
- Monitor API response times

## Security Considerations

### Data Protection
- Never commit secrets or API keys
- Use environment variables for configuration
- Implement proper input validation
- Follow OWASP security guidelines

### Authentication
- Use JWT tokens with proper expiration
- Implement rate limiting
- Validate user permissions on all endpoints
- Use HTTPS in production

## Documentation

### Code Documentation
- Use JSDoc for functions and classes
- Document complex algorithms
- Include usage examples
- Keep README.md updated

### API Documentation
- Update OpenAPI specs for new endpoints
- Include request/response examples
- Document error codes and messages
- Test documentation accuracy

## Deployment

### Environment Configuration
- Use feature flags for gradual rollouts
- Configure proper logging levels
- Set up health checks
- Monitor resource usage

### Docker Best Practices
- Use multi-stage builds
- Minimize image size
- Set proper security contexts
- Use official base images

## Getting Help

### Resources
- Project documentation in `/docs`
- API documentation at `/api-docs`
- Prisma schema in `/packages/backend/prisma`
- Component library in Storybook

### Communication
- Create GitHub issues for bugs
- Use discussions for questions
- Tag relevant team members in PRs
- Provide detailed reproduction steps for bugs
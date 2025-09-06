# Contributing to Career Copilot

Thank you for your interest in contributing to Career Copilot! This document provides guidelines and information for contributors.

## 🤝 How to Contribute

### Reporting Issues

Before creating a new issue, please:

1. **Search existing issues** to avoid duplicates
2. **Use the issue templates** provided
3. **Provide clear reproduction steps** for bugs
4. **Include system information** (OS, Node.js version, etc.)

### Suggesting Features

Feature requests are welcome! Please:

1. **Check the roadmap** to see if it's already planned
2. **Describe the use case** and problem it solves
3. **Consider the scope** - keep it focused and achievable
4. **Provide mockups or examples** if applicable

### Code Contributions

1. **Fork the repository**
2. **Create a feature branch** from `develop`
3. **Make your changes** following our coding standards
4. **Add tests** for new functionality
5. **Update documentation** as needed
6. **Submit a pull request**

## 🛠️ Development Setup

### Prerequisites

- Node.js 18+
- PostgreSQL 15+
- Redis 7+
- Git

### Local Setup

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/career-copilot.git
cd career-copilot

# Add upstream remote
git remote add upstream https://github.com/original-org/career-copilot.git

# Install dependencies
npm install

# Set up environment
cp env.example .env.local
# Edit .env.local with your configuration

# Run database migrations
npm run db:migrate
npm run db:seed

# Start development server
npm run dev
```

### Development Workflow

```bash
# Create feature branch
git checkout develop
git pull upstream develop
git checkout -b feature/your-feature-name

# Make changes and commit
git add .
git commit -m "feat: add your feature description"

# Push and create PR
git push origin feature/your-feature-name
```

## 📝 Coding Standards

### TypeScript

- Use TypeScript for all new code
- Define proper types and interfaces
- Avoid `any` type when possible
- Use meaningful variable and function names

### Code Style

We use Prettier and ESLint for code formatting:

```bash
# Format code
npx prettier --write .

# Lint code
npm run lint

# Fix lint issues
npm run lint -- --fix
```

### Commit Messages

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add new feature
fix: resolve bug in component
docs: update API documentation
style: format code with prettier
refactor: restructure database queries
test: add unit tests for validation
chore: update dependencies
```

### Code Organization

```
src/
├── app/              # Next.js pages and API routes
├── components/       # Reusable React components
├── lib/             # Business logic and utilities
├── types/           # TypeScript type definitions
└── utils/           # Pure utility functions
```

## 🧪 Testing

### Writing Tests

- **Unit tests** for utility functions and business logic
- **Integration tests** for API endpoints
- **Component tests** for React components
- **E2E tests** for critical user flows

### Test Structure

```typescript
// Example unit test
describe('ValidationService', () => {
  describe('validatePrompt', () => {
    it('should accept valid prompts', () => {
      const result = validatePrompt('I want to study engineering');
      expect(result.valid).toBe(true);
    });

    it('should reject empty prompts', () => {
      const result = validatePrompt('');
      expect(result.valid).toBe(false);
    });
  });
});
```

### Running Tests

```bash
# All tests
npm test

# Specific test file
npm test -- __tests__/lib/validation.test.ts

# Watch mode
npm run test:watch

# E2E tests
npm run test:e2e

# Coverage report
npm test -- --coverage
```

## 📚 Documentation

### Code Documentation

- Add JSDoc comments for public APIs
- Include examples in complex functions
- Document non-obvious business logic
- Keep comments up-to-date with code changes

### API Documentation

- Document all API endpoints
- Include request/response examples
- Specify error conditions
- Update OpenAPI spec if available

### README Updates

- Update feature lists
- Add configuration options
- Include troubleshooting steps
- Update deployment instructions

## 🚀 Pull Request Process

### Before Submitting

- [ ] Code follows style guidelines
- [ ] Tests are added and passing
- [ ] Documentation is updated
- [ ] No merge conflicts with target branch
- [ ] PR description is clear and complete

### PR Template Checklist

When creating a PR, ensure you:

- [ ] Fill out the PR template completely
- [ ] Link related issues
- [ ] Add screenshots for UI changes
- [ ] Describe testing performed
- [ ] Note any breaking changes

### Review Process

1. **Automated Checks**: CI/CD pipeline runs tests and linting
2. **Code Review**: Maintainers review code quality and architecture
3. **Testing**: Manual testing of new features
4. **Approval**: At least one maintainer approval required
5. **Merge**: Squash and merge to maintain clean history

## 🏗️ Architecture Guidelines

### Component Design

- Keep components small and focused
- Use composition over inheritance
- Implement proper TypeScript props
- Follow React best practices

### API Design

- RESTful endpoints with consistent naming
- Proper HTTP status codes
- Input validation and sanitization
- Error handling with meaningful messages

### Database Design

- Use migrations for schema changes
- Index frequently queried columns
- Avoid N+1 queries
- Implement proper foreign key constraints

### State Management

- Use React hooks for local state
- Minimize global state
- Keep state close to where it's used
- Consider performance implications

## 🔒 Security Guidelines

### Input Validation

- Validate all user inputs
- Sanitize data before processing
- Use parameterized queries
- Implement rate limiting

### Authentication & Authorization

- Hash sensitive data
- Use secure session management
- Implement proper access controls
- Follow OWASP guidelines

### Data Privacy

- Minimize data collection
- Implement data deletion
- Use hashed identifiers
- Comply with privacy regulations

## 🎯 Performance Guidelines

### Frontend Performance

- Optimize bundle size
- Implement code splitting
- Use React.memo for expensive components
- Minimize re-renders

### Backend Performance

- Implement caching strategies
- Optimize database queries
- Use connection pooling
- Monitor API response times

### Database Performance

- Use appropriate indexes
- Optimize query patterns
- Monitor slow queries
- Implement pagination

## 🐛 Debugging Guidelines

### Development Debugging

```bash
# Enable debug logging
DEBUG=career-copilot:* npm run dev

# Database query logging
DATABASE_LOGGING=true npm run dev

# Redis command logging
REDIS_DEBUG=true npm run dev
```

### Production Debugging

- Use structured logging
- Implement error tracking
- Monitor key metrics
- Set up alerts for critical issues

## 🚀 Release Process

### Version Management

We use [Semantic Versioning](https://semver.org/):

- **MAJOR** version for incompatible API changes
- **MINOR** version for backward-compatible functionality
- **PATCH** version for backward-compatible bug fixes

### Release Steps

1. Update version in `package.json`
2. Update `CHANGELOG.md`
3. Create release PR to `main`
4. Tag release after merge
5. Deploy to production

## 📞 Getting Help

### Communication Channels

- **GitHub Issues**: Bug reports and feature requests
- **GitHub Discussions**: General questions and ideas
- **Discord**: Real-time chat with community
- **Email**: Direct contact for sensitive issues

### Maintainer Response Times

- **Critical bugs**: Within 24 hours
- **Regular issues**: Within 1 week
- **Feature requests**: Within 2 weeks
- **Pull requests**: Within 1 week

## 🏆 Recognition

Contributors are recognized in:

- README contributors section
- Release notes
- Annual contributor highlights
- Special badges for significant contributions

## 📋 Contributor License Agreement

By contributing to Career Copilot, you agree that:

- Your contributions are your original work
- You grant us perpetual license to use your contributions
- Your contributions don't violate any third-party rights
- You have the right to make the contributions

## 🌟 Code of Conduct

### Our Pledge

We pledge to make participation in our project a harassment-free experience for everyone, regardless of:

- Age, body size, disability, ethnicity
- Gender identity and expression
- Level of experience, nationality
- Personal appearance, race, religion
- Sexual identity and orientation

### Our Standards

**Positive behavior includes:**
- Using welcoming and inclusive language
- Being respectful of differing viewpoints
- Gracefully accepting constructive criticism
- Focusing on what's best for the community
- Showing empathy towards other community members

**Unacceptable behavior includes:**
- Harassment in any form
- Discriminatory language or actions
- Personal attacks or insults
- Publishing private information without permission
- Any conduct that could be considered inappropriate

### Enforcement

Instances of abusive, harassing, or otherwise unacceptable behavior may be reported to the project maintainers. All complaints will be reviewed and investigated promptly and fairly.

---

Thank you for contributing to Career Copilot! Together, we can build amazing tools to help students achieve their career goals. 🚀

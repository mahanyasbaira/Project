# Career Copilot MVP

> AI-powered career guidance platform for Indian students, built with Next.js and powered by official education sources.

[![CI/CD](https://github.com/your-org/career-copilot/workflows/CI/CD%20Pipeline/badge.svg)](https://github.com/your-org/career-copilot/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat&logo=next.js&logoColor=white)](https://nextjs.org/)

## 🎯 Overview

Career Copilot is a production-ready MVP that provides personalized career guidance for Indian students. It combines web search with curated NIRF data and AI-powered analysis to deliver actionable career advice through an intuitive ChatGPT-style interface.

### Key Features

- 💬 **ChatGPT-style Interface** - Intuitive conversation-based career guidance
- 🔍 **Official Source Integration** - NIRF, NTA, AICTE, and verified college data
- 📊 **Interactive Flowcharts** - Mermaid-powered career path visualization
- 🏛️ **College Recommendations** - Curated shortlists with official rankings
- ⚡ **Real-time Search** - Cached web search with multiple providers
- 🔐 **Privacy-first** - Hashed user IDs, no PII storage
- 📱 **Mobile Responsive** - Works seamlessly on all devices
- 🚀 **Production Ready** - Docker, CI/CD, monitoring, and scaling

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 15+
- Redis 7+
- API keys for LLM and search providers

### 1. Clone and Install

```bash
git clone https://github.com/your-org/career-copilot.git
cd career-copilot
npm install
```

### 2. Environment Setup

```bash
cp env.example .env.local
```

Configure your environment variables:

```env
# Required API Keys
GROQ_API_KEY=your_groq_api_key
SERPER_API_KEY=your_serper_api_key

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/career_copilot
REDIS_URL=redis://localhost:6379

# Admin
ADMIN_SECRET=your_secure_admin_secret
```

### 3. Database Setup

```bash
# Run migrations
npm run db:migrate

# Seed with NIRF data
npm run db:seed
```

### 4. Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

## 🐳 Docker Deployment

### Development

```bash
docker-compose -f docker-compose.dev.yml up
```

### Production

```bash
docker-compose up -d
```

Access the application at http://localhost:3000

**Additional Services:**
- Adminer (Database UI): http://localhost:8080
- Redis Commander: http://localhost:8081

## 📁 Project Structure

```
career-copilot/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/               # API routes
│   │   ├── globals.css        # Global styles
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Home page
│   ├── components/            # React components
│   │   ├── ui/               # Base UI components
│   │   └── chat/             # Chat-specific components
│   ├── lib/                  # Core business logic
│   │   ├── database.ts       # Database operations
│   │   ├── search.ts         # Search providers
│   │   ├── llm.ts           # LLM providers
│   │   ├── validation.ts     # Input validation & JSON repair
│   │   ├── rate-limit.ts     # Rate limiting
│   │   ├── redis.ts          # Redis operations
│   │   └── utils.ts          # Utility functions
│   └── types/                # TypeScript definitions
├── database/                 # Database schema & migrations
├── scripts/                  # Utility scripts
├── __tests__/               # Unit & integration tests
├── e2e/                     # End-to-end tests
├── data/                    # Sample data & imports
└── docs/                    # Additional documentation
```

## 🔌 API Endpoints

### Core APIs

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/answer` | POST | Main career guidance endpoint |
| `/api/search` | POST | Web search with caching |
| `/api/feedback` | POST | User feedback collection |
| `/api/user/delete` | POST | GDPR-compliant data deletion |
| `/api/health` | GET | System health check |

### Admin APIs

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/data/import-nirf` | POST | Import NIRF CSV data |
| `/api/data/import-nirf` | GET | View import status |
| `/api/data/import-nirf` | DELETE | Delete data by year |

### Example Usage

```bash
# Get career guidance
curl -X POST http://localhost:3000/api/answer \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "I finished 12th Science, want Data Science career",
    "user": {
      "id": "user123",
      "location": "Mumbai",
      "budget": "mid"
    }
  }'

# Import NIRF data (admin only)
curl -X POST http://localhost:3000/api/data/import-nirf \
  -H "Authorization: Bearer YOUR_ADMIN_SECRET" \
  -F "file=@nirf-2024.csv" \
  -F "year=2024"
```

## 🧪 Testing

### Run All Tests

```bash
npm test                 # Unit tests
npm run test:e2e        # End-to-end tests
npm run test:watch      # Watch mode
```

### Test Coverage

```bash
npm run test -- --coverage
```

### Individual Test Suites

```bash
npm test -- __tests__/lib/search.test.ts
npm test -- __tests__/api/
npx playwright test e2e/career-copilot.spec.ts
```

## 📊 Data Management

### NIRF Data Import

1. **Prepare CSV file** with columns: `institute_name`, `program`, `city`, `state`, `rank`, `year`, `fees`, `website`

2. **Import via API**:
```bash
curl -X POST http://localhost:3000/api/data/import-nirf \
  -H "Authorization: Bearer YOUR_ADMIN_SECRET" \
  -F "file=@your-nirf-data.csv" \
  -F "year=2024" \
  -F "category=engineering"
```

3. **Import via Script**:
```bash
node scripts/seed.js path/to/nirf-2024.csv
```

### Database Operations

```bash
# Reset database
npm run db:migrate

# Seed with sample data
npm run db:seed

# Custom import
node scripts/seed.js data/custom-colleges.csv
```

## ⚙️ Configuration

### Provider Configuration

**LLM Providers** (choose one):
```env
LLM_PROVIDER=groq          # or deepseek
GROQ_API_KEY=your_key
DEEPSEEK_API_KEY=your_key
```

**Search Providers** (choose one):
```env
SEARCH_PROVIDER=serper     # or google_cse
SERPER_API_KEY=your_key
GOOGLE_CSE_KEY=your_key
GOOGLE_CSE_CX=your_cx
```

### Rate Limiting

```env
RATE_LIMIT_REQUESTS_PER_MINUTE=3
RATE_LIMIT_REQUESTS_PER_DAY=30
```

### Cache Configuration

```env
SEARCH_CACHE_TTL=86400     # 24 hours
ANSWER_CACHE_TTL=604800    # 7 days
```

## 🔒 Security & Privacy

### Data Protection

- **No PII Storage**: User IDs are hashed using SHA-256
- **Data Deletion**: GDPR-compliant user data deletion via `/api/user/delete`
- **Rate Limiting**: IP and user-based limits prevent abuse
- **Input Sanitization**: All inputs are validated and sanitized

### Security Headers

The application includes security headers and follows OWASP guidelines:

- HTTPS enforcement
- CSRF protection
- XSS prevention
- SQL injection prevention

## 📈 Monitoring & Observability

### Health Checks

```bash
curl http://localhost:3000/api/health
```

Returns system status including database, Redis, search, and LLM service health.

### Metrics

- Request counts and latency
- Token usage and costs
- Cache hit rates
- Error rates and types

### Logging

Structured logging with different levels:
- `ERROR`: System errors and failures
- `WARN`: Rate limits and validation failures
- `INFO`: Request completion and metrics
- `DEBUG`: Detailed execution flow

## 🚀 Deployment

### Vercel (Frontend + API)

1. **Deploy to Vercel**:
```bash
npm install -g vercel
vercel --prod
```

2. **Configure Environment Variables** in Vercel dashboard

3. **Set up External Services**:
   - Database: Neon, Supabase, or PlanetScale
   - Cache: Upstash Redis

### VPS Deployment

1. **Server Setup**:
```bash
# Clone repository
git clone https://github.com/your-org/career-copilot.git
cd career-copilot

# Install dependencies
npm install
npm run build

# Start with PM2
npm install -g pm2
pm2 start ecosystem.config.js
```

2. **Docker Deployment**:
```bash
docker-compose up -d
```

### Kubernetes

See `k8s/` directory for Kubernetes manifests.

## 💰 Cost Estimation

### Monthly Costs (10K queries)

| Service | Cost | Notes |
|---------|------|-------|
| LLM (Groq) | ~$5 | 1M tokens ≈ $0.10 |
| Search (Serper) | ~$25 | 10K queries ≈ $2.50 |
| Database (Neon) | $0-29 | Free tier available |
| Redis (Upstash) | $0-8 | Free tier available |
| Hosting (Vercel) | $0-20 | Hobby plan free |
| **Total** | **$30-87** | With caching optimizations |

### Cost Optimization

- **Aggressive Caching**: 90%+ cache hit rate reduces search costs
- **LLM Selection**: Groq is 10x cheaper than OpenAI
- **Rate Limiting**: Prevents abuse and unexpected costs

## 🛠️ Development

### Adding New Features

1. **Create Feature Branch**:
```bash
git checkout -b feature/new-feature
```

2. **Add Tests**:
```bash
# Unit tests
touch __tests__/lib/new-feature.test.ts

# E2E tests  
touch e2e/new-feature.spec.ts
```

3. **Update Documentation**:
```bash
# Update API docs
# Update README if needed
```

### Code Quality

```bash
npm run lint          # ESLint
npm run type-check    # TypeScript
npx prettier --write . # Formatting
```

### Database Migrations

```bash
# Create migration
echo "ALTER TABLE..." > database/migrations/001-new-feature.sql

# Run migration
npm run db:migrate
```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

See [CONTRIBUTING.md](CONTRIBUTING.md) for detailed guidelines.

## 📚 Additional Documentation

- [API Reference](docs/api-reference.md)
- [Architecture Overview](docs/architecture.md)
- [Deployment Guide](docs/deployment.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Cost Optimization](docs/cost-optimization.md)

## 🐛 Troubleshooting

### Common Issues

**Database Connection Errors**:
```bash
# Check connection
npm run db:migrate
# Verify DATABASE_URL format
```

**Redis Connection Issues**:
```bash
# Test Redis connection
redis-cli ping
# Check REDIS_URL format
```

**LLM API Errors**:
```bash
# Verify API keys
curl -H "Authorization: Bearer $GROQ_API_KEY" https://api.groq.com/...
```

**Build Failures**:
```bash
# Clear cache
rm -rf .next node_modules
npm install
npm run build
```

### Getting Help

- 📧 **Email**: support@career-copilot.com
- 💬 **Discord**: [Join our community](https://discord.gg/career-copilot)
- 🐛 **Issues**: [GitHub Issues](https://github.com/your-org/career-copilot/issues)

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **NIRF** for official college rankings and data
- **NTA** for entrance exam information
- **AICTE** for technical education guidelines
- **Open Source Community** for the amazing tools and libraries

---

<div align="center">

**[🌟 Star this project](https://github.com/your-org/career-copilot)** if you find it helpful!

Made with ❤️ for Indian students and their families.

[Website](https://career-copilot.com) • [Documentation](https://docs.career-copilot.com) • [Community](https://discord.gg/career-copilot)

</div>

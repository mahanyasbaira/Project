# API Reference

This document provides detailed information about the Career Copilot API endpoints.

## Base URL

```
Production: https://career-copilot.com/api
Development: http://localhost:3000/api
```

## Authentication

### Admin Endpoints

Admin endpoints require Bearer token authentication:

```bash
curl -H "Authorization: Bearer YOUR_ADMIN_SECRET" \
     https://career-copilot.com/api/data/import-nirf
```

### Rate Limiting

All endpoints are rate-limited:
- **Per IP**: 3 requests per minute
- **Per User**: 30 requests per day

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 30
X-RateLimit-Remaining: 29
X-RateLimit-Reset: 2024-01-01T00:00:00Z
```

## Core Endpoints

### POST /api/answer

Get AI-powered career guidance based on user query and profile.

**Request Body:**
```json
{
  "prompt": "I finished 12th Science, want to become a Data Scientist",
  "user": {
    "id": "user123",
    "location": "Mumbai",
    "budget": "mid",
    "preferences": {
      "field": "technology",
      "timeline": "4-years"
    }
  },
  "options": {
    "use_vector": false
  }
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "answer_id": "uuid-here",
    "summary": "Two viable paths for Data Science...",
    "exams": [
      {
        "name": "JEE Main",
        "when": "Jan-Apr",
        "official": "https://nta.ac.in"
      }
    ],
    "tracks": [
      {
        "name": "B.Tech (CSE/AI/DS)",
        "entrance": "JEE Main/Advanced",
        "why": "Strong math foundation + industry placements"
      }
    ],
    "shortlist": [
      {
        "college": "IIT Bombay",
        "program": "B.Tech CSE",
        "source": "NIRF 2024",
        "url": "https://iitb.ac.in",
        "rank": 1
      }
    ],
    "flowchart_mermaid": "flowchart TD\n  A[HS Science] --> B[JEE Main]",
    "sources": [
      {
        "url": "https://nirfindia.org/ranking/2024",
        "title": "NIRF Engineering Rankings 2024",
        "snippet": "Top engineering colleges in India",
        "label": "NIRF 2024",
        "year": "2024"
      }
    ],
    "insufficient_official_info": false,
    "processing_time_ms": 3500,
    "tokens_used": {
      "input": 150,
      "output": 800
    },
    "cost_estimate": 0.02
  }
}
```

**Error Responses:**

```json
// 400 Bad Request - Invalid input
{
  "success": false,
  "error": "Invalid request format",
  "details": ["prompt is required", "user.id is required"]
}

// 429 Too Many Requests
{
  "success": false,
  "error": "Rate limit exceeded",
  "retry_after": 60
}

// 500 Internal Server Error
{
  "success": false,
  "validation_failed": true,
  "error": "Failed to generate valid response",
  "details": ["flowchart_mermaid: Invalid Mermaid syntax"]
}
```

### POST /api/search

Perform web search with caching for career-related queries.

**Request Body:**
```json
{
  "q": "best engineering colleges India 2024",
  "gl": "in",
  "hl": "en",
  "num": 5
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "query": "best engineering colleges India 2024",
    "results": [
      {
        "title": "Top Engineering Colleges in India 2024",
        "url": "https://nirfindia.org/ranking/2024",
        "snippet": "List of top engineering colleges...",
        "domain": "nirfindia.org",
        "rank": 1
      }
    ],
    "cached": false
  }
}
```

### POST /api/feedback

Submit feedback for an answer.

**Request Body:**
```json
{
  "answer_id": "uuid-here",
  "rating": "up",
  "comment": "Very helpful guidance, thank you!"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Feedback recorded successfully"
}
```

### POST /api/user/delete

Delete all user data (GDPR compliance).

**Request Body:**
```json
{
  "user_id": "user123"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "User data deleted successfully",
  "deleted_at": "2024-01-01T00:00:00Z"
}
```

### GET /api/health

System health check endpoint.

**Response (200 OK):**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00Z",
  "total_response_time_ms": 45,
  "version": "0.1.0",
  "environment": "production",
  "services": {
    "database": {
      "status": "healthy",
      "response_time_ms": 12
    },
    "redis": {
      "status": "healthy",
      "response_time_ms": 8
    },
    "search": {
      "status": "healthy",
      "provider": {
        "name": "serper",
        "configured": true
      },
      "response_time_ms": 15
    },
    "llm": {
      "status": "healthy",
      "provider": {
        "name": "groq",
        "models": ["mixtral-8x7b-32768"],
        "configured": true
      },
      "response_time_ms": 10
    }
  }
}
```

## Admin Endpoints

### POST /api/data/import-nirf

Import NIRF data from CSV file.

**Headers:**
```
Authorization: Bearer YOUR_ADMIN_SECRET
Content-Type: multipart/form-data
```

**Form Data:**
```
file: nirf-2024.csv (CSV file)
year: 2024
category: engineering
clear_existing: true
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "total_processed": 200,
    "successful_imports": 195,
    "errors_count": 5,
    "errors": [
      "Row 45: Missing institute name",
      "Row 67: Invalid URL format"
    ],
    "year": 2024,
    "category": "engineering"
  },
  "message": "Successfully imported 195 colleges for 2024"
}
```

### GET /api/data/import-nirf

Get import status and history.

**Headers:**
```
Authorization: Bearer YOUR_ADMIN_SECRET
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "college_stats": [
      {
        "nirf_year": 2024,
        "total_colleges": 195,
        "states_covered": 28,
        "best_rank": 1,
        "worst_rank": 200
      }
    ],
    "recent_imports": [
      {
        "created_at": "2024-01-01T00:00:00Z",
        "details": {
          "year": 2024,
          "total_processed": 200,
          "successful_imports": 195
        }
      }
    ],
    "total_colleges": 195
  }
}
```

### DELETE /api/data/import-nirf?year=2024

Delete imported data for a specific year.

**Headers:**
```
Authorization: Bearer YOUR_ADMIN_SECRET
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Deleted 195 records for year 2024",
  "records_deleted": 195
}
```

## Error Handling

### Standard Error Format

All API errors follow this format:

```json
{
  "success": false,
  "error": "Error type",
  "message": "Human-readable error message",
  "details": ["Additional error details"],
  "code": "ERROR_CODE",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### HTTP Status Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Missing/invalid auth |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error |
| 503 | Service Unavailable - System unhealthy |

### Common Error Codes

| Code | Description |
|------|-------------|
| `VALIDATION_ERROR` | Input validation failed |
| `RATE_LIMIT_ERROR` | Rate limit exceeded |
| `AUTH_ERROR` | Authentication failed |
| `NOT_FOUND` | Resource not found |
| `INTERNAL_ERROR` | Unexpected server error |
| `SERVICE_UNAVAILABLE` | External service unavailable |

## Request/Response Examples

### Complete Career Guidance Flow

```bash
# 1. Get career guidance
curl -X POST http://localhost:3000/api/answer \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "I am in 12th grade, interested in AI and Machine Learning. Budget is moderate. Prefer colleges in South India.",
    "user": {
      "id": "student123",
      "location": "Bangalore",
      "budget": "mid"
    }
  }'

# 2. Submit positive feedback
curl -X POST http://localhost:3000/api/feedback \
  -H "Content-Type: application/json" \
  -d '{
    "answer_id": "answer-uuid-from-step-1",
    "rating": "up",
    "comment": "Very comprehensive guidance!"
  }'

# 3. Check system health
curl http://localhost:3000/api/health
```

### Admin Data Management

```bash
# 1. Import new NIRF data
curl -X POST http://localhost:3000/api/data/import-nirf \
  -H "Authorization: Bearer YOUR_ADMIN_SECRET" \
  -F "file=@nirf-engineering-2024.csv" \
  -F "year=2024" \
  -F "category=engineering"

# 2. Check import status
curl -H "Authorization: Bearer YOUR_ADMIN_SECRET" \
     http://localhost:3000/api/data/import-nirf

# 3. Delete old data
curl -X DELETE \
  -H "Authorization: Bearer YOUR_ADMIN_SECRET" \
  "http://localhost:3000/api/data/import-nirf?year=2023"
```

## SDK Examples

### JavaScript/TypeScript

```typescript
// Career Copilot API Client
class CareerCopilotAPI {
  constructor(private baseURL: string) {}

  async getCareerGuidance(prompt: string, userProfile: any) {
    const response = await fetch(`${this.baseURL}/api/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, user: userProfile })
    });
    
    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }
    
    return response.json();
  }

  async submitFeedback(answerId: string, rating: 'up' | 'down', comment?: string) {
    const response = await fetch(`${this.baseURL}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answer_id: answerId, rating, comment })
    });
    
    return response.json();
  }
}

// Usage
const api = new CareerCopilotAPI('http://localhost:3000');

const guidance = await api.getCareerGuidance(
  "I want to study computer science",
  { id: "user123", location: "Mumbai", budget: "mid" }
);

console.log(guidance.data.summary);
```

### Python

```python
import requests
import json

class CareerCopilotAPI:
    def __init__(self, base_url: str):
        self.base_url = base_url
    
    def get_career_guidance(self, prompt: str, user_profile: dict):
        response = requests.post(
            f"{self.base_url}/api/answer",
            json={"prompt": prompt, "user": user_profile}
        )
        response.raise_for_status()
        return response.json()
    
    def submit_feedback(self, answer_id: str, rating: str, comment: str = None):
        payload = {"answer_id": answer_id, "rating": rating}
        if comment:
            payload["comment"] = comment
            
        response = requests.post(
            f"{self.base_url}/api/feedback",
            json=payload
        )
        return response.json()

# Usage
api = CareerCopilotAPI("http://localhost:3000")

guidance = api.get_career_guidance(
    "I want to study engineering",
    {"id": "user123", "location": "Delhi", "budget": "high"}
)

print(guidance["data"]["summary"])
```

## Rate Limiting Details

### Rate Limit Headers

Every response includes rate limiting information:

```http
X-RateLimit-Limit: 30
X-RateLimit-Remaining: 25
X-RateLimit-Reset: 1704067200
X-RateLimit-Window: 86400
```

### Rate Limit Strategies

1. **IP-based**: 3 requests per minute per IP
2. **User-based**: 30 requests per day per user
3. **Endpoint-specific**: Some endpoints have stricter limits

### Handling Rate Limits

```javascript
async function makeAPIRequest(url, data) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      body: JSON.stringify(data)
    });
    
    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      console.log(`Rate limited. Retry after ${retryAfter} seconds`);
      
      // Wait and retry
      await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
      return makeAPIRequest(url, data);
    }
    
    return response.json();
  } catch (error) {
    console.error('API request failed:', error);
    throw error;
  }
}
```

## Webhook Events (Future)

*Note: Webhooks are planned for future releases*

### Event Types

- `answer.created` - New career guidance generated
- `feedback.submitted` - User feedback received
- `data.imported` - New NIRF data imported
- `user.deleted` - User data deletion completed

### Webhook Payload Example

```json
{
  "event": "answer.created",
  "timestamp": "2024-01-01T00:00:00Z",
  "data": {
    "answer_id": "uuid-here",
    "user_id": "user123",
    "prompt": "career guidance query",
    "processing_time_ms": 3500
  }
}
```

---

For more information, see the [main documentation](../README.md) or [contact support](mailto:support@career-copilot.com).

import { z } from 'zod';

// Core API schemas
export const AnswerSchema = z.object({
  summary: z.string(),
  exams: z.array(z.object({
    name: z.string(),
    when: z.string().optional(),
    official: z.string().url()
  })),
  tracks: z.array(z.object({
    name: z.string(),
    entrance: z.string(),
    why: z.string()
  })),
  shortlist: z.array(z.object({
    college: z.string(),
    program: z.string(),
    source: z.string(),
    url: z.string().url(),
    rank: z.number().optional()
  })).min(1).max(6),
  flowchart_mermaid: z.string(),
  sources: z.array(z.object({
    url: z.string().url(),
    title: z.string().optional(),
    snippet: z.string().optional(),
    label: z.string().optional(),
    year: z.string().optional()
  })).max(10),
  insufficient_official_info: z.boolean().optional(),
  raw_text: z.string().optional()
});

export const SearchRequestSchema = z.object({
  q: z.string(),
  gl: z.string().default('in'),
  hl: z.string().default('en'),
  num: z.number().default(5)
});

export const SearchResultSchema = z.object({
  title: z.string(),
  url: z.string().url(),
  snippet: z.string(),
  domain: z.string(),
  rank: z.number()
});

export const SearchResponseSchema = z.object({
  query: z.string(),
  results: z.array(SearchResultSchema),
  cached: z.boolean()
});

export const AnswerRequestSchema = z.object({
  prompt: z.string(),
  user: z.object({
    id: z.string(),
    location: z.string().optional(),
    budget: z.string().optional(),
    preferences: z.record(z.any()).optional()
  }),
  options: z.object({
    use_vector: z.boolean().default(false)
  }).optional()
});

export const FeedbackRequestSchema = z.object({
  answer_id: z.string().uuid(),
  rating: z.enum(['up', 'down']),
  comment: z.string().optional()
});

// TypeScript types
export type Answer = z.infer<typeof AnswerSchema>;
export type SearchRequest = z.infer<typeof SearchRequestSchema>;
export type SearchResult = z.infer<typeof SearchResultSchema>;
export type SearchResponse = z.infer<typeof SearchResponseSchema>;
export type AnswerRequest = z.infer<typeof AnswerRequestSchema>;
export type FeedbackRequest = z.infer<typeof FeedbackRequestSchema>;

// Database types
export interface User {
  id: string;
  created_at: Date;
  hashed_id: string;
}

export interface Profile {
  id: string;
  user_id: string;
  profile_json: Record<string, any>;
  created_at: Date;
}

export interface Query {
  id: string;
  user_id: string;
  prompt: string;
  profile: Record<string, any>;
  created_at: Date;
}

export interface AnswerRecord {
  id: string;
  query_id: string;
  answer_json: Record<string, any>;
  raw_text: string;
  tokens_input: number;
  tokens_output: number;
  created_at: Date;
}

export interface Source {
  id: number;
  answer_id: string;
  url: string;
  domain: string;
  label: string;
  year: string;
  snippet: string;
}

export interface College {
  id: string;
  name: string;
  program: string;
  city: string;
  state: string;
  nirf_rank: number;
  nirf_year: number;
  fees_range: string;
  official_url: string;
}

// Chat types for frontend
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  structured_data?: Answer;
  timestamp: Date;
  loading?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  created_at: Date;
  updated_at: Date;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  validation_failed?: boolean;
  insufficient_official_info?: boolean;
  partial?: boolean;
}

// LLM Provider types
export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMRequest {
  model: string;
  messages: LLMMessage[];
  max_tokens?: number;
  temperature?: number;
  response_format?: 'json' | 'text';
  stream?: boolean;
}

export interface LLMResponse {
  content: string;
  tokens_used: {
    input: number;
    output: number;
  };
  cost_estimate?: number;
}

// Search Provider types
export interface SearchOptions {
  gl?: string;
  hl?: string;
  num?: number;
  cache_ttl?: number;
}

// Rate limiting
export interface RateLimit {
  limit: number;
  remaining: number;
  reset: Date;
}

// Admin types
export interface ImportStats {
  total_processed: number;
  successful_imports: number;
  errors: string[];
}

// Error types
export class CareerCopilotError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'CareerCopilotError';
  }
}

export class ValidationError extends CareerCopilotError {
  constructor(message: string, public details?: any) {
    super(message, 'VALIDATION_ERROR', 400);
  }
}

export class RateLimitError extends CareerCopilotError {
  constructor(message: string, public retryAfter: number) {
    super(message, 'RATE_LIMIT_ERROR', 429);
  }
}

import { getValidator, validateAndSanitizePrompt, sanitizeInput } from '@/lib/validation';
import { AnswerSchema } from '@/types';

// Mock LLM service
jest.mock('@/lib/llm', () => ({
  getLLMService: () => ({
    repairJSON: jest.fn().mockResolvedValue({
      content: '{"summary": "Fixed response", "exams": [], "tracks": [], "shortlist": [{"college": "Test", "program": "Test", "source": "Test", "url": "https://test.com"}], "flowchart_mermaid": "flowchart TD\\nA-->B", "sources": []}',
    }),
  }),
}));

describe('Validation Service', () => {
  describe('sanitizeInput', () => {
    it('should remove potentially harmful content', () => {
      expect(sanitizeInput('<script>alert("xss")</script>')).toBe('alert("xss")');
      expect(sanitizeInput('javascript:void(0)')).toBe('void(0)');
      expect(sanitizeInput('onclick="alert(1)"')).toBe('"alert(1)"');
      expect(sanitizeInput('  normal text  ')).toBe('normal text');
    });
  });

  describe('validateAndSanitizePrompt', () => {
    it('should validate and sanitize prompts', () => {
      const result = validateAndSanitizePrompt('I want to study engineering');
      expect(result.valid).toBe(true);
      expect(result.sanitized).toBe('I want to study engineering');
      expect(result.errors).toHaveLength(0);
    });

    it('should reject empty prompts', () => {
      const result = validateAndSanitizePrompt('');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Prompt cannot be empty');
    });

    it('should reject very short prompts', () => {
      const result = validateAndSanitizePrompt('hi');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Prompt is too short (min 10 characters)');
    });

    it('should reject very long prompts', () => {
      const longPrompt = 'a'.repeat(2001);
      const result = validateAndSanitizePrompt(longPrompt);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Prompt is too long (max 2000 characters)');
    });
  });

  describe('JSONValidator', () => {
    const validator = getValidator();

    it('should validate correct answer schema', async () => {
      const validAnswer = {
        summary: 'Test summary',
        exams: [{ name: 'JEE Main', official: 'https://nta.ac.in' }],
        tracks: [{ name: 'Engineering', entrance: 'JEE', why: 'Good career' }],
        shortlist: [{ 
          college: 'IIT Delhi', 
          program: 'B.Tech CSE', 
          source: 'NIRF 2024', 
          url: 'https://iitd.ac.in' 
        }],
        flowchart_mermaid: 'flowchart TD\nA[Start] --> B[End]',
        sources: [{ url: 'https://nirfindia.org' }],
      };

      const result = await validator.validateWithRepair(
        JSON.stringify(validAnswer),
        AnswerSchema,
        false
      );

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('should validate URL format', () => {
      expect(validator.validateURL('https://example.com')).toBe(true);
      expect(validator.validateURL('http://test.org')).toBe(true);
      expect(validator.validateURL('invalid-url')).toBe(false);
      expect(validator.validateURL('')).toBe(false);
    });

    it('should validate email format', () => {
      expect(validator.validateEmail('test@example.com')).toBe(true);
      expect(validator.validateEmail('user+tag@domain.co.in')).toBe(true);
      expect(validator.validateEmail('invalid-email')).toBe(false);
      expect(validator.validateEmail('test@')).toBe(false);
    });

    it('should validate year format', () => {
      expect(validator.validateYear('2024')).toBe(true);
      expect(validator.validateYear('2020')).toBe(true);
      expect(validator.validateYear('2030')).toBe(true);
      expect(validator.validateYear('2019')).toBe(false);
      expect(validator.validateYear('2031')).toBe(false);
      expect(validator.validateYear('invalid')).toBe(false);
    });
  });

  describe('Schema Validators', () => {
    it('should create search request validator', () => {
      const validator = getValidator().constructor.createSearchRequestValidator();
      
      const validRequest = {
        q: 'engineering colleges',
        gl: 'in',
        hl: 'en',
        num: 5,
      };

      expect(() => validator.parse(validRequest)).not.toThrow();
    });

    it('should create answer request validator', () => {
      const validator = getValidator().constructor.createAnswerRequestValidator();
      
      const validRequest = {
        prompt: 'I want to study computer science',
        user: {
          id: 'test-user-123',
          location: 'Mumbai',
          budget: 'mid' as const,
        },
      };

      expect(() => validator.parse(validRequest)).not.toThrow();
    });

    it('should create feedback validator', () => {
      const validator = getValidator().constructor.createFeedbackValidator();
      
      const validFeedback = {
        answer_id: '123e4567-e89b-12d3-a456-426614174000',
        rating: 'up' as const,
        comment: 'Very helpful response',
      };

      expect(() => validator.parse(validFeedback)).not.toThrow();
    });
  });
});

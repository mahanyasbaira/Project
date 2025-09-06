import { z } from 'zod';
import { AnswerSchema, Answer } from '@/types';
import { getLLMService, extractJSONFromResponse } from './llm';

export interface ValidationResult<T = any> {
  success: boolean;
  data?: T;
  errors?: string[];
  repaired?: boolean;
}

export interface RepairAttempt {
  attempt: number;
  originalResponse: string;
  repairedResponse?: string;
  validationErrors: string[];
  success: boolean;
}

// Main validation class with repair capabilities
export class JSONValidator {
  private maxRepairAttempts = 2;
  private llmService = getLLMService();

  // Validate and optionally repair LLM response
  async validateWithRepair<T>(
    response: string,
    schema: z.ZodSchema<T>,
    enableRepair = true
  ): Promise<ValidationResult<T>> {
    const repairHistory: RepairAttempt[] = [];
    let currentResponse = response;
    
    for (let attempt = 0; attempt <= this.maxRepairAttempts; attempt++) {
      try {
        // Extract JSON from response
        const jsonData = extractJSONFromResponse(currentResponse);
        
        // Validate against schema
        const validatedData = schema.parse(jsonData);
        
        return {
          success: true,
          data: validatedData,
          repaired: attempt > 0,
        };
      } catch (error: any) {
        const validationErrors = this.extractValidationErrors(error);
        
        repairHistory.push({
          attempt,
          originalResponse: currentResponse,
          validationErrors,
          success: false,
        });
        
        // If this is the last attempt or repair is disabled, return failure
        if (attempt >= this.maxRepairAttempts || !enableRepair) {
          return {
            success: false,
            errors: validationErrors,
          };
        }
        
        // Attempt to repair the JSON
        try {
          const repairResponse = await this.llmService.repairJSON(
            currentResponse,
            validationErrors
          );
          
          currentResponse = repairResponse.content;
          repairHistory[repairHistory.length - 1].repairedResponse = currentResponse;
        } catch (repairError) {
          console.error('JSON repair failed:', repairError);
          return {
            success: false,
            errors: [...validationErrors, 'Repair attempt failed'],
          };
        }
      }
    }
    
    return {
      success: false,
      errors: ['Maximum repair attempts exceeded'],
    };
  }

  // Validate career answer specifically
  async validateCareerAnswer(response: string): Promise<ValidationResult<Answer>> {
    const result = await this.validateWithRepair(response, AnswerSchema, true);
    
    if (result.success && result.data) {
      // Additional business logic validation
      const additionalValidation = this.validateCareerAnswerBusinessLogic(result.data);
      if (!additionalValidation.valid) {
        return {
          success: false,
          errors: additionalValidation.errors,
        };
      }
    }
    
    return result;
  }

  // Business logic validation for career answers
  private validateCareerAnswerBusinessLogic(answer: Answer): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    // Check if we have sufficient official sources
    const officialSources = answer.sources.filter(source => 
      this.isOfficialSource(source.url)
    );
    
    if (officialSources.length < 2 && !answer.insufficient_official_info) {
      errors.push('Insufficient official sources detected but insufficient_official_info not set');
    }
    
    // Validate Mermaid syntax
    if (!this.isValidMermaidSyntax(answer.flowchart_mermaid)) {
      errors.push('Invalid Mermaid flowchart syntax');
    }
    
    // Check for reasonable number of recommendations
    if (answer.shortlist.length === 0) {
      errors.push('No college recommendations provided');
    }
    
    if (answer.shortlist.length > 6) {
      errors.push('Too many college recommendations (max 6)');
    }
    
    // Validate exam information
    if (answer.exams.length === 0) {
      errors.push('No exam information provided');
    }
    
    // Check for year information in sources
    const sourcesWithoutYear = answer.sources.filter(source => !source.year);
    if (sourcesWithoutYear.length > answer.sources.length / 2) {
      errors.push('Too many sources without year information');
    }
    
    return {
      valid: errors.length === 0,
      errors,
    };
  }

  // Check if URL is from official source
  private isOfficialSource(url: string): boolean {
    const officialDomains = [
      'nirfindia.org',
      'nta.ac.in',
      'aicte-india.org',
      'ugc.ac.in',
      'education.gov.in',
      'iit.ac.in',
      'iisc.ac.in',
      'nit.ac.in',
      'iiit.ac.in',
      'aiims.edu',
    ];
    
    try {
      const domain = new URL(url).hostname.replace('www.', '');
      return officialDomains.some(officialDomain => 
        domain.endsWith(officialDomain)
      );
    } catch {
      return false;
    }
  }

  // Basic Mermaid syntax validation
  private isValidMermaidSyntax(mermaid: string): boolean {
    if (!mermaid || mermaid.trim().length === 0) {
      return false;
    }
    
    // Check for basic Mermaid flowchart structure
    const hasFlowchartDeclaration = /^(flowchart|graph)\s+(TD|TB|BT|RL|LR)/m.test(mermaid);
    const hasNodes = /\w+\[.*?\]|\w+\(.*?\)|\w+\{.*?\}/.test(mermaid);
    const hasConnections = /-->|---/.test(mermaid);
    
    return hasFlowchartDeclaration && hasNodes && hasConnections;
  }

  // Extract validation errors from Zod error
  private extractValidationErrors(error: any): string[] {
    if (error.errors && Array.isArray(error.errors)) {
      return error.errors.map((e: any) => {
        const path = e.path.length > 0 ? `${e.path.join('.')}: ` : '';
        return `${path}${e.message}`;
      });
    }
    
    return [error.message || 'Unknown validation error'];
  }

  // Validate individual fields
  validateURL(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  validateYear(year: string): boolean {
    const yearNum = parseInt(year);
    return !isNaN(yearNum) && yearNum >= 2020 && yearNum <= 2030;
  }

  // Schema-specific validators
  static createSearchRequestValidator() {
    return z.object({
      q: z.string().min(1, 'Query cannot be empty').max(500, 'Query too long'),
      gl: z.string().length(2).default('in'),
      hl: z.string().length(2).default('en'),
      num: z.number().min(1).max(10).default(5),
    });
  }

  static createAnswerRequestValidator() {
    return z.object({
      prompt: z.string().min(10, 'Prompt too short').max(2000, 'Prompt too long'),
      user: z.object({
        id: z.string().min(1),
        location: z.string().optional(),
        budget: z.enum(['low', 'mid', 'high']).optional(),
        preferences: z.record(z.any()).optional(),
      }),
      options: z.object({
        use_vector: z.boolean().default(false),
      }).optional(),
    });
  }

  static createFeedbackValidator() {
    return z.object({
      answer_id: z.string().uuid('Invalid answer ID'),
      rating: z.enum(['up', 'down']),
      comment: z.string().max(1000).optional(),
    });
  }
}

// Utility functions
export function sanitizeInput(input: string): string {
  // Remove potentially harmful characters
  return input
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
}

export function validateAndSanitizePrompt(prompt: string): {
  valid: boolean;
  sanitized: string;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (!prompt || prompt.trim().length === 0) {
    errors.push('Prompt cannot be empty');
  }
  
  if (prompt.length > 2000) {
    errors.push('Prompt is too long (max 2000 characters)');
  }
  
  if (prompt.length < 10) {
    errors.push('Prompt is too short (min 10 characters)');
  }
  
  const sanitized = sanitizeInput(prompt);
  
  return {
    valid: errors.length === 0,
    sanitized,
    errors,
  };
}

// Common validation patterns
export const ValidationPatterns = {
  indianPhone: /^(\+91|91|0)?[6-9]\d{9}$/,
  indianPincode: /^[1-9][0-9]{5}$/,
  percentage: /^(100|[1-9]?[0-9])(\.\d{1,2})?$/,
  grade: /^[ABCDEF][+-]?$|^[0-9]{1,2}(\.[0-9])?$/,
  year: /^(19|20)\d{2}$/,
};

// Singleton instance
let validator: JSONValidator | null = null;

export function getValidator(): JSONValidator {
  if (!validator) {
    validator = new JSONValidator();
  }
  return validator;
}

export default JSONValidator;

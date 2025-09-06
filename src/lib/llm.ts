import Groq from 'groq-sdk';
import OpenAI from 'openai';
import { LLMMessage, LLMRequest, LLMResponse } from '@/types';

// Abstract base class for LLM providers
abstract class LLMProvider {
  abstract call(request: LLMRequest): Promise<LLMResponse>;
  abstract getName(): string;
  abstract getModels(): string[];
  abstract estimateCost(inputTokens: number, outputTokens: number): number;
}

// Groq implementation
class GroqProvider extends LLMProvider {
  private client: Groq;
  private models = [
    'mixtral-8x7b-32768',
    'llama2-70b-4096',
    'gemma-7b-it',
  ];

  constructor(apiKey: string) {
    super();
    this.client = new Groq({ apiKey });
  }

  getName(): string {
    return 'groq';
  }

  getModels(): string[] {
    return this.models;
  }

  async call(request: LLMRequest): Promise<LLMResponse> {
    try {
      const response = await this.client.chat.completions.create({
        messages: request.messages.map(msg => ({
          role: msg.role,
          content: msg.content,
        })),
        model: request.model || 'mixtral-8x7b-32768',
        max_tokens: request.max_tokens || 1200,
        temperature: request.temperature || 0.2,
        stream: false,
      });

      const choice = response.choices[0];
      if (!choice || !choice.message) {
        throw new Error('No response from Groq');
      }

      const inputTokens = response.usage?.prompt_tokens || 0;
      const outputTokens = response.usage?.completion_tokens || 0;

      return {
        content: choice.message.content || '',
        tokens_used: {
          input: inputTokens,
          output: outputTokens,
        },
        cost_estimate: this.estimateCost(inputTokens, outputTokens),
      };
    } catch (error) {
      console.error('Groq API error:', error);
      throw new Error('LLM provider error');
    }
  }

  estimateCost(inputTokens: number, outputTokens: number): number {
    // Groq pricing (approximate, as of 2024)
    const inputCostPer1K = 0.0001; // $0.0001 per 1K input tokens
    const outputCostPer1K = 0.0002; // $0.0002 per 1K output tokens
    
    return (inputTokens / 1000) * inputCostPer1K + (outputTokens / 1000) * outputCostPer1K;
  }
}

// DeepSeek implementation (using OpenAI-compatible API)
class DeepSeekProvider extends LLMProvider {
  private client: OpenAI;
  private models = [
    'deepseek-chat',
    'deepseek-coder',
  ];

  constructor(apiKey: string) {
    super();
    this.client = new OpenAI({
      apiKey,
      baseURL: 'https://api.deepseek.com/v1',
    });
  }

  getName(): string {
    return 'deepseek';
  }

  getModels(): string[] {
    return this.models;
  }

  async call(request: LLMRequest): Promise<LLMResponse> {
    try {
      const response = await this.client.chat.completions.create({
        messages: request.messages.map(msg => ({
          role: msg.role as any,
          content: msg.content,
        })),
        model: request.model || 'deepseek-chat',
        max_tokens: request.max_tokens || 1200,
        temperature: request.temperature || 0.2,
        stream: false,
      });

      const choice = response.choices[0];
      if (!choice || !choice.message) {
        throw new Error('No response from DeepSeek');
      }

      const inputTokens = response.usage?.prompt_tokens || 0;
      const outputTokens = response.usage?.completion_tokens || 0;

      return {
        content: choice.message.content || '',
        tokens_used: {
          input: inputTokens,
          output: outputTokens,
        },
        cost_estimate: this.estimateCost(inputTokens, outputTokens),
      };
    } catch (error) {
      console.error('DeepSeek API error:', error);
      throw new Error('LLM provider error');
    }
  }

  estimateCost(inputTokens: number, outputTokens: number): number {
    // DeepSeek pricing (approximate)
    const inputCostPer1K = 0.00014; // $0.00014 per 1K input tokens
    const outputCostPer1K = 0.00028; // $0.00028 per 1K output tokens
    
    return (inputTokens / 1000) * inputCostPer1K + (outputTokens / 1000) * outputCostPer1K;
  }
}

// Main LLM service
class LLMService {
  private provider: LLMProvider;
  private totalTokensUsed = { input: 0, output: 0 };
  private totalCost = 0;

  constructor() {
    this.provider = this.createProvider();
  }

  private createProvider(): LLMProvider {
    const providerName = process.env.LLM_PROVIDER || 'groq';
    
    switch (providerName) {
      case 'groq':
        const groqKey = process.env.GROQ_API_KEY;
        if (!groqKey) {
          throw new Error('GROQ_API_KEY environment variable is required');
        }
        return new GroqProvider(groqKey);
        
      case 'deepseek':
        const deepseekKey = process.env.DEEPSEEK_API_KEY;
        if (!deepseekKey) {
          throw new Error('DEEPSEEK_API_KEY environment variable is required');
        }
        return new DeepSeekProvider(deepseekKey);
        
      default:
        throw new Error(`Unknown LLM provider: ${providerName}`);
    }
  }

  async call(request: LLMRequest): Promise<LLMResponse> {
    const response = await this.provider.call(request);
    
    // Track usage
    this.totalTokensUsed.input += response.tokens_used.input;
    this.totalTokensUsed.output += response.tokens_used.output;
    this.totalCost += response.cost_estimate || 0;
    
    return response;
  }

  // Career-specific system prompt
  getCareerSystemPrompt(): string {
    return `You are an India-focused career advisor. Always prefer official sources (NIRF, NTA, AICTE, college official pages). Output only valid JSON that matches the schema. Cite URLs for any fact. If you quote a ranking, include the ranking year. If you cannot verify facts with at least two official sources, set "insufficient_official_info": true and provide verification steps. Keep temperature 0.2. Do not produce any chain-of-thought or internal deliberation. Use concise, actionable language.

Focus on:
1. Official government sources (NIRF, NTA, AICTE, UGC)
2. Verified college websites and rankings
3. Current admission processes and requirements
4. Realistic career paths and timelines
5. Cost considerations for Indian families

Always structure your response as valid JSON matching the required schema.`;
  }

  // Generate career advice with structured output
  async generateCareerAdvice(
    userPrompt: string,
    userProfile: Record<string, any>,
    searchResults: any[]
  ): Promise<LLMResponse> {
    const systemPrompt = this.getCareerSystemPrompt();
    
    const searchContext = searchResults
      .map(result => `- ${result.title} - ${result.snippet} - ${result.url}`)
      .join('\n');

    const userMessage = `User profile: ${JSON.stringify(userProfile)}
Question: ${userPrompt}
Search snippets:
${searchContext}

Using these search snippets and your knowledge, produce JSON matching the schema.`;

    return this.call({
      model: this.getDefaultModel(),
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      max_tokens: 1200,
      temperature: 0.2,
      response_format: 'json',
    });
  }

  // Repair invalid JSON response
  async repairJSON(
    originalResponse: string,
    validationErrors: string[]
  ): Promise<LLMResponse> {
    const repairPrompt = `Your previous answer failed validation for these fields: ${validationErrors.join(', ')}. 

Original response:
${originalResponse}

Please return only corrected JSON matching schema exactly without any extra text.`;

    return this.call({
      model: this.getDefaultModel(),
      messages: [
        { role: 'system', content: this.getCareerSystemPrompt() },
        { role: 'user', content: repairPrompt },
      ],
      max_tokens: 1200,
      temperature: 0.1, // Lower temperature for repair
      response_format: 'json',
    });
  }

  // Get default model for the current provider
  getDefaultModel(): string {
    const models = this.provider.getModels();
    return models[0]; // Return first available model
  }

  // Get available models
  getAvailableModels(): string[] {
    return this.provider.getModels();
  }

  // Get provider info
  getProviderInfo(): { name: string; models: string[]; configured: boolean } {
    return {
      name: this.provider.getName(),
      models: this.provider.getModels(),
      configured: true,
    };
  }

  // Get usage statistics
  getUsageStats(): {
    provider: string;
    total_tokens: { input: number; output: number };
    estimated_cost: number;
  } {
    return {
      provider: this.provider.getName(),
      total_tokens: this.totalTokensUsed,
      estimated_cost: this.totalCost,
    };
  }

  // Reset usage statistics
  resetUsageStats(): void {
    this.totalTokensUsed = { input: 0, output: 0 };
    this.totalCost = 0;
  }

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.call({
        model: this.getDefaultModel(),
        messages: [
          { role: 'system', content: 'You are a helpful assistant.' },
          { role: 'user', content: 'Say "OK" if you can respond.' },
        ],
        max_tokens: 10,
        temperature: 0,
      });
      
      return response.content.toLowerCase().includes('ok');
    } catch (error) {
      console.error('LLM health check failed:', error);
      return false;
    }
  }
}

// Utility functions for JSON extraction and validation
export function extractJSONFromResponse(response: string): any {
  // Try to find JSON in the response
  const jsonMatch = response.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch (error) {
      console.error('Failed to parse extracted JSON:', error);
    }
  }
  
  // Try to parse the entire response as JSON
  try {
    return JSON.parse(response);
  } catch (error) {
    console.error('Failed to parse response as JSON:', error);
    throw new Error('No valid JSON found in response');
  }
}

export function validateJSONResponse(data: any, schema: any): { valid: boolean; errors: string[] } {
  try {
    schema.parse(data);
    return { valid: true, errors: [] };
  } catch (error: any) {
    const errors = error.errors?.map((e: any) => `${e.path.join('.')}: ${e.message}`) || [error.message];
    return { valid: false, errors };
  }
}

// Singleton instance
let llmService: LLMService | null = null;

export function getLLMService(): LLMService {
  if (!llmService) {
    llmService = new LLMService();
  }
  return llmService;
}

export default LLMService;

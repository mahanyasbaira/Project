import { NextRequest, NextResponse } from 'next/server';
import { getSearchService } from '@/lib/search';
import { getLLMService } from '@/lib/llm';
import { getValidator } from '@/lib/validation';
import { getDatabase } from '@/lib/database';
import { checkCombinedRateLimit, isRateLimited, formatRateLimitError } from '@/lib/rate-limit';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Get client IP and user info for rate limiting
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';
    
    // Parse request body
    const body = await request.json();
    const validator = getValidator();
    const answerRequestValidator = validator.constructor.createAnswerRequestValidator();
    
    let validatedRequest;
    try {
      validatedRequest = answerRequestValidator.parse(body);
    } catch (error: any) {
      return NextResponse.json({
        success: false,
        error: 'Invalid request format',
        details: error.errors?.map((e: any) => e.message) || [error.message],
      }, { status: 400 });
    }

    // Check rate limits
    try {
      await checkCombinedRateLimit(ip, validatedRequest.user.id);
    } catch (error) {
      if (isRateLimited(error)) {
        return NextResponse.json(formatRateLimitError(error), { status: 429 });
      }
    }

    // Initialize services
    const searchService = getSearchService();
    const llmService = getLLMService();
    const db = getDatabase();

    // Create or get user
    const hashedUserId = crypto
      .createHash('sha256')
      .update(validatedRequest.user.id)
      .digest('hex');
    
    let user = await db.getUserByHashedId(hashedUserId);
    if (!user) {
      user = await db.createUser(hashedUserId);
    }

    // Create query record
    const queryRecord = await db.createQuery(
      user.id,
      validatedRequest.prompt,
      validatedRequest.user
    );

    try {
      // Step 1: Search for relevant information
      const searchQueries = generateSearchQueries(validatedRequest.prompt, validatedRequest.user);
      const searchPromises = searchQueries.map(query => 
        searchService.searchCareerInfo(query, { num: 5 })
      );
      
      const searchResults = await Promise.all(searchPromises);
      const allResults = searchResults.flatMap(result => result.results);

      // Step 2: Get curated data from database
      const curatedColleges = await db.searchColleges(
        extractSearchTerms(validatedRequest.prompt),
        10
      );

      // Step 3: Generate LLM response
      const llmResponse = await llmService.generateCareerAdvice(
        validatedRequest.prompt,
        validatedRequest.user,
        allResults
      );

      // Step 4: Validate and potentially repair the response
      const validationResult = await validator.validateCareerAnswer(llmResponse.content);
      
      if (!validationResult.success) {
        console.error('Validation failed:', validationResult.errors);
        return NextResponse.json({
          success: false,
          validation_failed: true,
          error: 'Failed to generate valid response',
          details: validationResult.errors,
          raw_response: process.env.NODE_ENV === 'development' ? llmResponse.content : undefined,
        }, { status: 500 });
      }

      const answer = validationResult.data!;

      // Step 5: Enhance answer with curated data if needed
      if (answer.shortlist.length < 3 && curatedColleges.length > 0) {
        answer.shortlist = [
          ...answer.shortlist,
          ...curatedColleges.slice(0, 3 - answer.shortlist.length).map(college => ({
            college: college.name,
            program: college.program || 'Various Programs',
            source: `NIRF ${college.nirf_year}`,
            url: college.official_url || `https://nirfindia.org/ranking/${college.nirf_year}/Engineering.html`,
            rank: college.nirf_rank,
          }))
        ];
      }

      // Step 6: Store answer in database
      const answerRecord = await db.createAnswer(
        queryRecord.id,
        answer,
        llmResponse.content,
        llmResponse.tokens_used.input,
        llmResponse.tokens_used.output
      );

      // Step 7: Store sources
      if (answer.sources.length > 0) {
        await db.createSources(
          answerRecord.id,
          answer.sources.map(source => ({
            url: source.url,
            domain: extractDomain(source.url),
            label: source.label || '',
            year: source.year || '',
            snippet: source.snippet || '',
          }))
        );
      }

      // Step 8: Check for insufficient official info
      const officialSourceCount = answer.sources.filter(source => 
        isOfficialSource(source.url)
      ).length;

      if (officialSourceCount < 2) {
        answer.insufficient_official_info = true;
      }

      // Calculate processing time
      const processingTime = Date.now() - startTime;

      return NextResponse.json({
        success: true,
        data: {
          ...answer,
          answer_id: answerRecord.id,
          processing_time_ms: processingTime,
          tokens_used: llmResponse.tokens_used,
          cost_estimate: llmResponse.cost_estimate,
          sources_count: {
            total: answer.sources.length,
            official: officialSourceCount,
          },
          repaired: validationResult.repaired || false,
        },
      });

    } catch (error: any) {
      console.error('Answer generation error:', error);
      
      // Try to provide partial answer from curated data
      if (curatedColleges.length > 0) {
        const partialAnswer = {
          summary: 'Unable to generate complete analysis. Here are some relevant institutions from our database.',
          exams: [
            { name: 'JEE Main', when: 'January-April', official: 'https://nta.ac.in' },
            { name: 'CUET-UG', when: 'April-May', official: 'https://exams.nta.ac.in' }
          ],
          tracks: [
            { name: 'Engineering', entrance: 'JEE Main/Advanced', why: 'Direct technical career path' }
          ],
          shortlist: curatedColleges.slice(0, 5).map(college => ({
            college: college.name,
            program: college.program || 'Various Programs',
            source: `NIRF ${college.nirf_year}`,
            url: college.official_url || '',
            rank: college.nirf_rank,
          })),
          flowchart_mermaid: `flowchart TD
            A[Your Profile] --> B[Entrance Exams]
            B --> C[College Selection]
            C --> D[Career Path]`,
          sources: [],
          insufficient_official_info: true,
          partial: true,
        };

        return NextResponse.json({
          success: true,
          partial: true,
          data: partialAnswer,
          error: 'Partial response due to service issues',
        });
      }

      return NextResponse.json({
        success: false,
        error: 'Failed to generate career advice',
        message: 'Please try again in a few seconds',
        retry_suggested: true,
      }, { status: 500 });
    }

  } catch (error: any) {
    console.error('Answer API error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Service temporarily unavailable',
    }, { status: 500 });
  }
}

// Generate multiple search queries from user prompt
function generateSearchQueries(prompt: string, user: any): string[] {
  const baseQueries = [];
  
  // Extract key terms
  const terms = extractSearchTerms(prompt);
  
  // Generate India-specific queries
  baseQueries.push(`${terms} India colleges admission 2024`);
  baseQueries.push(`${terms} NIRF ranking official`);
  baseQueries.push(`${terms} entrance exams India official`);
  
  if (user.location) {
    baseQueries.push(`${terms} colleges ${user.location} admission`);
  }
  
  return baseQueries.slice(0, 3); // Limit to 3 searches
}

// Extract search terms from prompt
function extractSearchTerms(prompt: string): string {
  // Simple keyword extraction - in production, use more sophisticated NLP
  const keywords = prompt
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 3)
    .filter(word => !['want', 'need', 'looking', 'interested', 'like', 'prefer'].includes(word))
    .slice(0, 5)
    .join(' ');
  
  return keywords || prompt.substring(0, 50);
}

// Extract domain from URL
function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return '';
  }
}

// Check if source is official
function isOfficialSource(url: string): boolean {
  const officialDomains = [
    'nirfindia.org',
    'nta.ac.in',
    'aicte-india.org',
    'ugc.ac.in',
    'education.gov.in',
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

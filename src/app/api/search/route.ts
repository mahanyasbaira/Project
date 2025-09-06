import { NextRequest, NextResponse } from 'next/server';
import { getSearchService } from '@/lib/search';
import { getValidator } from '@/lib/validation';
import { rateLimiters, checkCombinedRateLimit, isRateLimited, formatRateLimitError } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
  try {
    // Get client IP for rate limiting
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';
    
    // Check rate limits
    try {
      await checkCombinedRateLimit(ip);
    } catch (error) {
      if (isRateLimited(error)) {
        return NextResponse.json(formatRateLimitError(error), { status: 429 });
      }
    }

    // Parse and validate request body
    const body = await request.json();
    const validator = getValidator();
    const searchRequestValidator = validator.constructor.createSearchRequestValidator();
    
    let validatedRequest;
    try {
      validatedRequest = searchRequestValidator.parse(body);
    } catch (error: any) {
      return NextResponse.json({
        success: false,
        error: 'Invalid request format',
        details: error.errors?.map((e: any) => e.message) || [error.message],
      }, { status: 400 });
    }

    // Perform search
    const searchService = getSearchService();
    const searchResponse = await searchService.searchCareerInfo(
      validatedRequest.q,
      {
        gl: validatedRequest.gl,
        hl: validatedRequest.hl,
        num: validatedRequest.num,
      }
    );

    // Return successful response
    return NextResponse.json({
      success: true,
      data: searchResponse,
    });

  } catch (error: any) {
    console.error('Search API error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Search service unavailable',
    }, { status: 500 });
  }
}

// Health check endpoint
export async function GET(request: NextRequest) {
  try {
    const searchService = getSearchService();
    const isHealthy = await searchService.healthCheck();
    
    if (isHealthy) {
      return NextResponse.json({
        success: true,
        service: 'search',
        status: 'healthy',
        provider: searchService.getProviderInfo(),
      });
    } else {
      return NextResponse.json({
        success: false,
        service: 'search',
        status: 'unhealthy',
      }, { status: 503 });
    }
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      service: 'search',
      status: 'error',
      error: error.message,
    }, { status: 500 });
  }
}

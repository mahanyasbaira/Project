import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/database';
import { getValidator } from '@/lib/validation';
import { checkCombinedRateLimit, isRateLimited, formatRateLimitError } from '@/lib/rate-limit';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    // Get client IP for rate limiting
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';
    
    // Check rate limits (more lenient for feedback)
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
    const feedbackValidator = validator.constructor.createFeedbackValidator();
    
    let validatedRequest;
    try {
      validatedRequest = feedbackValidator.parse(body);
    } catch (error: any) {
      return NextResponse.json({
        success: false,
        error: 'Invalid request format',
        details: error.errors?.map((e: any) => e.message) || [error.message],
      }, { status: 400 });
    }

    const db = getDatabase();

    // Verify the answer exists
    const answer = await db.getAnswer(validatedRequest.answer_id);
    if (!answer) {
      return NextResponse.json({
        success: false,
        error: 'Answer not found',
      }, { status: 404 });
    }

    // Get user ID if provided (optional for feedback)
    let userId = null;
    if (body.user_id) {
      const hashedUserId = crypto
        .createHash('sha256')
        .update(body.user_id)
        .digest('hex');
      
      const user = await db.getUserByHashedId(hashedUserId);
      if (user) {
        userId = user.id;
      }
    }

    // Store feedback
    await db.createFeedback(
      validatedRequest.answer_id,
      userId,
      validatedRequest.rating,
      validatedRequest.comment
    );

    return NextResponse.json({
      success: true,
      message: 'Feedback recorded successfully',
    });

  } catch (error: any) {
    console.error('Feedback API error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Unable to record feedback',
    }, { status: 500 });
  }
}

// Get feedback statistics (for admin/monitoring)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const answerId = searchParams.get('answer_id');
    
    if (!answerId) {
      return NextResponse.json({
        success: false,
        error: 'answer_id parameter required',
      }, { status: 400 });
    }

    const db = getDatabase();
    
    // Get feedback stats for the answer
    const result = await db.query(
      `SELECT 
        rating,
        COUNT(*) as count,
        ARRAY_AGG(comment) FILTER (WHERE comment IS NOT NULL) as comments
       FROM feedback 
       WHERE answer_id = $1 
       GROUP BY rating`,
      [answerId]
    );

    const stats = {
      total_feedback: 0,
      positive: 0,
      negative: 0,
      comments: [] as string[],
    };

    result.rows.forEach((row: any) => {
      stats.total_feedback += parseInt(row.count);
      if (row.rating === 'up') {
        stats.positive = parseInt(row.count);
      } else if (row.rating === 'down') {
        stats.negative = parseInt(row.count);
      }
      if (row.comments) {
        stats.comments.push(...row.comments.filter((c: string) => c));
      }
    });

    return NextResponse.json({
      success: true,
      data: stats,
    });

  } catch (error: any) {
    console.error('Feedback stats error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
    }, { status: 500 });
  }
}

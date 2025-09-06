import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/database';
import { checkCombinedRateLimit, isRateLimited, formatRateLimitError } from '@/lib/rate-limit';
import crypto from 'crypto';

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

    // Parse request body
    const body = await request.json();
    
    if (!body.user_id) {
      return NextResponse.json({
        success: false,
        error: 'user_id is required',
      }, { status: 400 });
    }

    const db = getDatabase();
    
    // Hash the user ID to match our storage format
    const hashedUserId = crypto
      .createHash('sha256')
      .update(body.user_id)
      .digest('hex');
    
    // Find the user
    const user = await db.getUserByHashedId(hashedUserId);
    
    if (!user) {
      return NextResponse.json({
        success: false,
        error: 'User not found',
      }, { status: 404 });
    }

    // Delete user data (cascading deletes will handle related data)
    await db.deleteUser(user.id);

    // Log the deletion for audit purposes
    await db.query(
      'INSERT INTO admin_logs (action, details) VALUES ($1, $2)',
      [
        'user_data_deletion',
        JSON.stringify({
          user_id: user.id,
          hashed_id: hashedUserId,
          deleted_at: new Date().toISOString(),
          ip_address: ip,
        })
      ]
    );

    return NextResponse.json({
      success: true,
      message: 'User data deleted successfully',
      deleted_at: new Date().toISOString(),
    });

  } catch (error: any) {
    console.error('User deletion error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Unable to delete user data',
    }, { status: 500 });
  }
}

// Get user data summary (for user to see what data we have)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('user_id');
    
    if (!userId) {
      return NextResponse.json({
        success: false,
        error: 'user_id parameter required',
      }, { status: 400 });
    }

    const db = getDatabase();
    
    // Hash the user ID
    const hashedUserId = crypto
      .createHash('sha256')
      .update(userId)
      .digest('hex');
    
    // Find the user
    const user = await db.getUserByHashedId(hashedUserId);
    
    if (!user) {
      return NextResponse.json({
        success: true,
        data: {
          user_found: false,
          message: 'No data found for this user ID',
        },
      });
    }

    // Get data summary
    const queriesResult = await db.query(
      'SELECT COUNT(*) as count FROM queries WHERE user_id = $1',
      [user.id]
    );
    
    const answersResult = await db.query(
      'SELECT COUNT(*) as count FROM answers a JOIN queries q ON a.query_id = q.id WHERE q.user_id = $1',
      [user.id]
    );
    
    const feedbackResult = await db.query(
      'SELECT COUNT(*) as count FROM feedback WHERE user_id = $1',
      [user.id]
    );

    const profilesResult = await db.query(
      'SELECT COUNT(*) as count FROM profiles WHERE user_id = $1',
      [user.id]
    );

    return NextResponse.json({
      success: true,
      data: {
        user_found: true,
        created_at: user.created_at,
        data_summary: {
          queries: parseInt(queriesResult.rows[0].count),
          answers: parseInt(answersResult.rows[0].count),
          feedback_given: parseInt(feedbackResult.rows[0].count),
          profiles: parseInt(profilesResult.rows[0].count),
        },
        note: 'All data is stored with hashed identifiers to protect privacy',
      },
    });

  } catch (error: any) {
    console.error('User data summary error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
    }, { status: 500 });
  }
}

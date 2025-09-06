import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/database';
import { getRedisClient } from '@/lib/redis';
import { getSearchService } from '@/lib/search';
import { getLLMService } from '@/lib/llm';

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  const healthChecks: Record<string, any> = {};

  try {
    // Database health check
    try {
      const db = getDatabase();
      const dbHealthy = await db.healthCheck();
      healthChecks.database = {
        status: dbHealthy ? 'healthy' : 'unhealthy',
        response_time_ms: Date.now() - startTime,
      };
    } catch (error: any) {
      healthChecks.database = {
        status: 'error',
        error: error.message,
        response_time_ms: Date.now() - startTime,
      };
    }

    // Redis health check
    try {
      const redis = getRedisClient();
      await redis.connect();
      const redisHealthy = await redis.healthCheck();
      healthChecks.redis = {
        status: redisHealthy ? 'healthy' : 'unhealthy',
        response_time_ms: Date.now() - startTime,
      };
    } catch (error: any) {
      healthChecks.redis = {
        status: 'error',
        error: error.message,
        response_time_ms: Date.now() - startTime,
      };
    }

    // Search service health check
    try {
      const searchService = getSearchService();
      const searchHealthy = await Promise.race([
        searchService.healthCheck(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 5000)
        )
      ]);
      
      healthChecks.search = {
        status: searchHealthy ? 'healthy' : 'unhealthy',
        provider: searchService.getProviderInfo(),
        response_time_ms: Date.now() - startTime,
      };
    } catch (error: any) {
      healthChecks.search = {
        status: 'error',
        error: error.message,
        response_time_ms: Date.now() - startTime,
      };
    }

    // LLM service health check
    try {
      const llmService = getLLMService();
      const llmHealthy = await Promise.race([
        llmService.healthCheck(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 5000)
        )
      ]);
      
      healthChecks.llm = {
        status: llmHealthy ? 'healthy' : 'unhealthy',
        provider: llmService.getProviderInfo(),
        response_time_ms: Date.now() - startTime,
      };
    } catch (error: any) {
      healthChecks.llm = {
        status: 'error',
        error: error.message,
        response_time_ms: Date.now() - startTime,
      };
    }

    // Overall health status
    const allHealthy = Object.values(healthChecks).every(
      (check: any) => check.status === 'healthy'
    );

    const totalResponseTime = Date.now() - startTime;

    const response = {
      status: allHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      total_response_time_ms: totalResponseTime,
      version: process.env.npm_package_version || '0.1.0',
      environment: process.env.NODE_ENV || 'development',
      services: healthChecks,
    };

    return NextResponse.json(response, {
      status: allHealthy ? 200 : 503,
    });

  } catch (error: any) {
    console.error('Health check error:', error);
    
    return NextResponse.json({
      status: 'error',
      timestamp: new Date().toISOString(),
      total_response_time_ms: Date.now() - startTime,
      error: error.message,
      services: healthChecks,
    }, { status: 500 });
  }
}

// Detailed health check with metrics
export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const includeMetrics = body.include_metrics || false;
    
    const healthData: any = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {},
    };

    // Database metrics
    if (includeMetrics) {
      try {
        const db = getDatabase();
        
        // Get basic stats
        const stats = await Promise.all([
          db.query('SELECT COUNT(*) as count FROM users'),
          db.query('SELECT COUNT(*) as count FROM queries'),
          db.query('SELECT COUNT(*) as count FROM answers'),
          db.query('SELECT COUNT(*) as count FROM colleges'),
          db.getDailyStats(7),
        ]);

        healthData.metrics = {
          total_users: parseInt(stats[0].rows[0].count),
          total_queries: parseInt(stats[1].rows[0].count),
          total_answers: parseInt(stats[2].rows[0].count),
          total_colleges: parseInt(stats[3].rows[0].count),
          daily_stats: stats[4],
        };
      } catch (error) {
        healthData.metrics = { error: 'Unable to fetch metrics' };
      }
    }

    // LLM usage stats
    if (includeMetrics) {
      try {
        const llmService = getLLMService();
        healthData.llm_usage = llmService.getUsageStats();
      } catch (error) {
        healthData.llm_usage = { error: 'Unable to fetch LLM stats' };
      }
    }

    healthData.total_response_time_ms = Date.now() - startTime;

    return NextResponse.json(healthData);

  } catch (error: any) {
    console.error('Detailed health check error:', error);
    
    return NextResponse.json({
      status: 'error',
      timestamp: new Date().toISOString(),
      total_response_time_ms: Date.now() - startTime,
      error: error.message,
    }, { status: 500 });
  }
}

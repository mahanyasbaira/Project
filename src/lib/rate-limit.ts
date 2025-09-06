import { getRedisClient, CacheKeys } from './redis';
import { RateLimit, RateLimitError } from '@/types';

export interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  keyGenerator: (identifier: string) => string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

export class RateLimiter {
  private redis = getRedisClient();
  private config: RateLimitConfig;

  constructor(config: RateLimitConfig) {
    this.config = config;
  }

  async checkLimit(identifier: string): Promise<RateLimit> {
    const key = this.config.keyGenerator(identifier);
    const windowMs = this.config.windowMs;
    const maxRequests = this.config.maxRequests;

    try {
      await this.redis.connect();

      // Get current count
      const current = await this.redis.get(key);
      const count = current ? parseInt(current) : 0;

      // Get TTL to calculate reset time
      const ttl = await this.redis.ttl(key);
      const resetTime = ttl > 0 
        ? new Date(Date.now() + ttl * 1000)
        : new Date(Date.now() + windowMs);

      if (count >= maxRequests) {
        throw new RateLimitError(
          'Rate limit exceeded',
          Math.ceil(ttl)
        );
      }

      // Increment counter
      const newCount = await this.redis.incr(key);
      
      // Set expiry if this is the first request in the window
      if (newCount === 1) {
        await this.redis.expire(key, Math.ceil(windowMs / 1000));
      }

      return {
        limit: maxRequests,
        remaining: Math.max(0, maxRequests - newCount),
        reset: resetTime,
      };
    } catch (error) {
      if (error instanceof RateLimitError) {
        throw error;
      }
      
      console.error('Rate limiting error:', error);
      // If Redis fails, allow the request (fail open)
      return {
        limit: maxRequests,
        remaining: maxRequests - 1,
        reset: new Date(Date.now() + windowMs),
      };
    }
  }

  async resetLimit(identifier: string): Promise<boolean> {
    try {
      const key = this.config.keyGenerator(identifier);
      await this.redis.connect();
      return await this.redis.del(key);
    } catch (error) {
      console.error('Rate limit reset error:', error);
      return false;
    }
  }

  async getRemainingRequests(identifier: string): Promise<number> {
    try {
      const key = this.config.keyGenerator(identifier);
      await this.redis.connect();
      
      const current = await this.redis.get(key);
      const count = current ? parseInt(current) : 0;
      
      return Math.max(0, this.config.maxRequests - count);
    } catch (error) {
      console.error('Get remaining requests error:', error);
      return this.config.maxRequests;
    }
  }
}

// Pre-configured rate limiters
export const rateLimiters = {
  // IP-based rate limiting (per minute)
  perMinute: new RateLimiter({
    windowMs: 60 * 1000, // 1 minute
    maxRequests: parseInt(process.env.RATE_LIMIT_REQUESTS_PER_MINUTE || '3'),
    keyGenerator: (ip: string) => CacheKeys.rateLimit.ip(ip),
  }),

  // User-based rate limiting (per day)
  perDay: new RateLimiter({
    windowMs: 24 * 60 * 60 * 1000, // 24 hours
    maxRequests: parseInt(process.env.RATE_LIMIT_REQUESTS_PER_DAY || '30'),
    keyGenerator: (userId: string) => CacheKeys.rateLimit.user(userId),
  }),

  // API endpoint specific rate limiting
  searchAPI: new RateLimiter({
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10,
    keyGenerator: (identifier: string) => `ratelimit:search:${identifier}`,
  }),

  answerAPI: new RateLimiter({
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 5,
    keyGenerator: (identifier: string) => `ratelimit:answer:${identifier}`,
  }),

  // Admin endpoints
  admin: new RateLimiter({
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 20,
    keyGenerator: (identifier: string) => `ratelimit:admin:${identifier}`,
  }),
};

// Middleware function for Next.js API routes
export function createRateLimitMiddleware(limiter: RateLimiter) {
  return async (req: any, res: any, next?: () => void) => {
    try {
      // Extract identifier (IP address or user ID)
      const identifier = getClientIdentifier(req);
      
      // Check rate limit
      const rateLimit = await limiter.checkLimit(identifier);
      
      // Set rate limit headers
      res.setHeader('X-RateLimit-Limit', rateLimit.limit);
      res.setHeader('X-RateLimit-Remaining', rateLimit.remaining);
      res.setHeader('X-RateLimit-Reset', rateLimit.reset.toISOString());
      
      if (next) {
        next();
      }
    } catch (error) {
      if (error instanceof RateLimitError) {
        res.setHeader('Retry-After', error.retryAfter);
        return res.status(429).json({
          success: false,
          error: 'Rate limit exceeded',
          retry_after: error.retryAfter,
        });
      }
      
      console.error('Rate limit middleware error:', error);
      if (next) {
        next();
      }
    }
  };
}

// Combined rate limiting for both IP and user
export async function checkCombinedRateLimit(
  ip: string,
  userId?: string
): Promise<{ ip: RateLimit; user?: RateLimit }> {
  const ipLimit = await rateLimiters.perMinute.checkLimit(ip);
  
  let userLimit: RateLimit | undefined;
  if (userId) {
    userLimit = await rateLimiters.perDay.checkLimit(userId);
  }
  
  return { ip: ipLimit, user: userLimit };
}

// Get client identifier from request
function getClientIdentifier(req: any): string {
  // Try to get IP from various headers
  const forwarded = req.headers['x-forwarded-for'];
  const realIP = req.headers['x-real-ip'];
  const remoteAddress = req.connection?.remoteAddress || req.socket?.remoteAddress;
  
  let ip = '';
  if (forwarded) {
    ip = Array.isArray(forwarded) ? forwarded[0] : forwarded.split(',')[0];
  } else if (realIP) {
    ip = Array.isArray(realIP) ? realIP[0] : realIP;
  } else if (remoteAddress) {
    ip = remoteAddress;
  }
  
  // Clean up IP address
  ip = ip.replace(/^::ffff:/, ''); // Remove IPv6 prefix for IPv4
  
  // Fallback to a default if we can't determine IP
  return ip || 'unknown';
}

// Utility functions
export function formatRateLimitError(error: RateLimitError): any {
  return {
    success: false,
    error: 'Rate limit exceeded',
    message: `Too many requests. Try again in ${error.retryAfter} seconds.`,
    retry_after: error.retryAfter,
  };
}

export function isRateLimited(error: any): error is RateLimitError {
  return error instanceof RateLimitError;
}

// Rate limit status for monitoring
export async function getRateLimitStatus(): Promise<{
  redis_connected: boolean;
  limiters_configured: number;
  total_keys: number;
}> {
  try {
    const redis = getRedisClient();
    await redis.connect();
    
    const connected = await redis.ping();
    
    // This would require scanning Redis keys in a production system
    // For now, just return basic info
    return {
      redis_connected: connected,
      limiters_configured: Object.keys(rateLimiters).length,
      total_keys: 0, // Would implement key counting
    };
  } catch (error) {
    return {
      redis_connected: false,
      limiters_configured: Object.keys(rateLimiters).length,
      total_keys: 0,
    };
  }
}

export default RateLimiter;

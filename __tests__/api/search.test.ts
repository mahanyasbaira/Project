/**
 * @jest-environment node
 */

import { NextRequest } from 'next/server';
import { POST, GET } from '@/app/api/search/route';

// Mock dependencies
jest.mock('@/lib/search', () => ({
  getSearchService: () => ({
    searchCareerInfo: jest.fn().mockResolvedValue({
      query: 'test query',
      results: [
        {
          title: 'Test Result',
          url: 'https://example.com',
          snippet: 'Test snippet',
          domain: 'example.com',
          rank: 1,
        },
      ],
      cached: false,
    }),
    healthCheck: jest.fn().mockResolvedValue(true),
    getProviderInfo: jest.fn().mockReturnValue({
      name: 'serper',
      configured: true,
    }),
  }),
}));

jest.mock('@/lib/validation', () => ({
  getValidator: () => ({
    constructor: {
      createSearchRequestValidator: () => ({
        parse: jest.fn().mockReturnValue({
          q: 'test query',
          gl: 'in',
          hl: 'en',
          num: 5,
        }),
      }),
    },
  }),
}));

jest.mock('@/lib/rate-limit', () => ({
  checkCombinedRateLimit: jest.fn().mockResolvedValue(undefined),
  isRateLimited: jest.fn().mockReturnValue(false),
  formatRateLimitError: jest.fn(),
}));

describe('/api/search', () => {
  describe('POST', () => {
    it('should handle valid search request', async () => {
      const request = new NextRequest('http://localhost:3000/api/search', {
        method: 'POST',
        body: JSON.stringify({
          q: 'engineering colleges India',
          gl: 'in',
          hl: 'en',
          num: 5,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toBeDefined();
      expect(data.data.results).toHaveLength(1);
    });

    it('should handle invalid request format', async () => {
      const request = new NextRequest('http://localhost:3000/api/search', {
        method: 'POST',
        body: JSON.stringify({
          // Missing required 'q' field
          gl: 'in',
        }),
      });

      // Mock validation to throw error
      const { getValidator } = require('@/lib/validation');
      getValidator().constructor.createSearchRequestValidator().parse.mockImplementationOnce(() => {
        throw new Error('Validation failed');
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toBe('Invalid request format');
    });
  });

  describe('GET', () => {
    it('should return health status', async () => {
      const request = new NextRequest('http://localhost:3000/api/search', {
        method: 'GET',
      });

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.service).toBe('search');
      expect(data.status).toBe('healthy');
    });

    it('should handle unhealthy service', async () => {
      const { getSearchService } = require('@/lib/search');
      getSearchService().healthCheck.mockResolvedValueOnce(false);

      const request = new NextRequest('http://localhost:3000/api/search', {
        method: 'GET',
      });

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.success).toBe(false);
      expect(data.status).toBe('unhealthy');
    });
  });
});

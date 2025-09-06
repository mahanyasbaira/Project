import axios from 'axios';
import { getRedisClient, CacheKeys } from './redis';
import { SearchRequest, SearchResult, SearchResponse, SearchOptions } from '@/types';

// Abstract base class for search providers
abstract class SearchProvider {
  abstract search(query: string, options: SearchOptions): Promise<SearchResult[]>;
  abstract getName(): string;
}

// Serper.dev implementation
class SerperSearchProvider extends SearchProvider {
  private apiKey: string;
  private baseUrl = 'https://google.serper.dev/search';

  constructor(apiKey: string) {
    super();
    this.apiKey = apiKey;
  }

  getName(): string {
    return 'serper';
  }

  async search(query: string, options: SearchOptions = {}): Promise<SearchResult[]> {
    try {
      const response = await axios.post(
        this.baseUrl,
        {
          q: query,
          gl: options.gl || 'in',
          hl: options.hl || 'en',
          num: options.num || 5,
        },
        {
          headers: {
            'X-API-KEY': this.apiKey,
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        }
      );

      const results = response.data.organic || [];
      return results.map((result: any, index: number) => ({
        title: result.title || '',
        url: result.link || '',
        snippet: result.snippet || '',
        domain: this.extractDomain(result.link || ''),
        rank: index + 1,
      }));
    } catch (error) {
      console.error('Serper search error:', error);
      throw new Error('Search provider error');
    }
  }

  private extractDomain(url: string): string {
    try {
      const domain = new URL(url).hostname;
      return domain.replace('www.', '');
    } catch {
      return '';
    }
  }
}

// Google Custom Search Engine implementation
class GoogleCSEProvider extends SearchProvider {
  private apiKey: string;
  private cx: string;
  private baseUrl = 'https://www.googleapis.com/customsearch/v1';

  constructor(apiKey: string, cx: string) {
    super();
    this.apiKey = apiKey;
    this.cx = cx;
  }

  getName(): string {
    return 'google_cse';
  }

  async search(query: string, options: SearchOptions = {}): Promise<SearchResult[]> {
    try {
      const response = await axios.get(this.baseUrl, {
        params: {
          key: this.apiKey,
          cx: this.cx,
          q: query,
          gl: options.gl || 'in',
          hl: options.hl || 'en',
          num: options.num || 5,
        },
        timeout: 10000,
      });

      const results = response.data.items || [];
      return results.map((result: any, index: number) => ({
        title: result.title || '',
        url: result.link || '',
        snippet: result.snippet || '',
        domain: this.extractDomain(result.link || ''),
        rank: index + 1,
      }));
    } catch (error) {
      console.error('Google CSE search error:', error);
      throw new Error('Search provider error');
    }
  }

  private extractDomain(url: string): string {
    try {
      const domain = new URL(url).hostname;
      return domain.replace('www.', '');
    } catch {
      return '';
    }
  }
}

// Main search service with caching
class SearchService {
  private provider: SearchProvider;
  private redis = getRedisClient();
  private defaultTTL = parseInt(process.env.SEARCH_CACHE_TTL || '86400'); // 24 hours

  constructor() {
    this.provider = this.createProvider();
  }

  private createProvider(): SearchProvider {
    const providerName = process.env.SEARCH_PROVIDER || 'serper';
    
    switch (providerName) {
      case 'serper':
        const serperKey = process.env.SERPER_API_KEY;
        if (!serperKey) {
          throw new Error('SERPER_API_KEY environment variable is required');
        }
        return new SerperSearchProvider(serperKey);
        
      case 'google_cse':
        const googleKey = process.env.GOOGLE_CSE_KEY;
        const googleCX = process.env.GOOGLE_CSE_CX;
        if (!googleKey || !googleCX) {
          throw new Error('GOOGLE_CSE_KEY and GOOGLE_CSE_CX environment variables are required');
        }
        return new GoogleCSEProvider(googleKey, googleCX);
        
      default:
        throw new Error(`Unknown search provider: ${providerName}`);
    }
  }

  async search(query: string, options: SearchOptions = {}): Promise<SearchResponse> {
    // Generate cache key
    const cacheKey = CacheKeys.search(query, options);
    
    // Try to get from cache first
    try {
      await this.redis.connect();
      const cached = await this.redis.get(cacheKey);
      
      if (cached) {
        const results = JSON.parse(cached);
        return {
          query,
          results,
          cached: true,
        };
      }
    } catch (error) {
      console.warn('Cache retrieval failed:', error);
      // Continue without cache
    }

    // If not in cache, fetch from provider
    try {
      const results = await this.provider.search(query, options);
      
      // Cache the results
      try {
        const ttl = options.cache_ttl || this.defaultTTL;
        await this.redis.set(cacheKey, JSON.stringify(results), ttl);
      } catch (error) {
        console.warn('Cache storage failed:', error);
        // Continue without caching
      }
      
      return {
        query,
        results,
        cached: false,
      };
    } catch (error) {
      console.error('Search failed:', error);
      throw error;
    }
  }

  // Enhanced search for career-specific queries
  async searchCareerInfo(query: string, options: SearchOptions = {}): Promise<SearchResponse> {
    // Add India-specific and official source modifiers
    const enhancedQuery = this.enhanceCareerQuery(query);
    return this.search(enhancedQuery, options);
  }

  private enhanceCareerQuery(query: string): string {
    // Add modifiers to prioritize official sources
    const officialSources = [
      'site:nirfindia.org',
      'site:nta.ac.in', 
      'site:aicte-india.org',
      'site:ugc.ac.in',
      'site:education.gov.in'
    ];
    
    // Check if query already contains official sources
    const hasOfficialSource = officialSources.some(source => 
      query.toLowerCase().includes(source.toLowerCase())
    );
    
    if (!hasOfficialSource) {
      // Add India context and prefer official sources
      return `${query} India official NIRF AICTE NTA`;
    }
    
    return query;
  }

  // Batch search for multiple queries
  async batchSearch(queries: string[], options: SearchOptions = {}): Promise<SearchResponse[]> {
    const promises = queries.map(query => this.search(query, options));
    return Promise.all(promises);
  }

  // Clear cache for a specific query
  async clearCache(query: string, options: SearchOptions = {}): Promise<boolean> {
    try {
      const cacheKey = CacheKeys.search(query, options);
      await this.redis.connect();
      return await this.redis.del(cacheKey);
    } catch (error) {
      console.error('Cache clear failed:', error);
      return false;
    }
  }

  // Get cache statistics
  async getCacheStats(): Promise<{ provider: string; cacheHits: number; cacheMisses: number }> {
    // This would require additional tracking in a production system
    return {
      provider: this.provider.getName(),
      cacheHits: 0, // Would track this in Redis
      cacheMisses: 0, // Would track this in Redis
    };
  }

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      // Test a simple search
      await this.search('test query', { num: 1 });
      return true;
    } catch (error) {
      console.error('Search health check failed:', error);
      return false;
    }
  }

  // Get provider info
  getProviderInfo(): { name: string; configured: boolean } {
    return {
      name: this.provider.getName(),
      configured: true,
    };
  }
}

// Singleton instance
let searchService: SearchService | null = null;

export function getSearchService(): SearchService {
  if (!searchService) {
    searchService = new SearchService();
  }
  return searchService;
}

// Utility functions
export function isOfficialSource(url: string): boolean {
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
    'du.ac.in',
    'jnu.ac.in',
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

export function extractYear(text: string): string | null {
  // Extract year from text (2020-2030 range)
  const yearMatch = text.match(/\b(20[2-3][0-9])\b/);
  return yearMatch ? yearMatch[1] : null;
}

export function categorizeSource(url: string, title: string = '', snippet: string = ''): {
  category: string;
  reliability: 'high' | 'medium' | 'low';
  year?: string;
} {
  const content = `${title} ${snippet}`.toLowerCase();
  
  if (isOfficialSource(url)) {
    return {
      category: 'official',
      reliability: 'high',
      year: extractYear(content) || undefined,
    };
  }
  
  if (url.includes('wikipedia.org')) {
    return {
      category: 'reference',
      reliability: 'medium',
      year: extractYear(content) || undefined,
    };
  }
  
  if (url.includes('careers360.com') || url.includes('shiksha.com')) {
    return {
      category: 'education_portal',
      reliability: 'medium',
      year: extractYear(content) || undefined,
    };
  }
  
  return {
    category: 'general',
    reliability: 'low',
    year: extractYear(content) || undefined,
  };
}

export default SearchService;

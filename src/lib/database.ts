import { Pool, PoolClient } from 'pg';
import { User, Profile, Query, AnswerRecord, Source, College } from '@/types';

class Database {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
  }

  async query(text: string, params?: any[]): Promise<any> {
    const client = await this.pool.connect();
    try {
      const result = await client.query(text, params);
      return result;
    } finally {
      client.release();
    }
  }

  async transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // User operations
  async createUser(hashedId: string): Promise<User> {
    const result = await this.query(
      'INSERT INTO users (hashed_id) VALUES ($1) RETURNING *',
      [hashedId]
    );
    return result.rows[0];
  }

  async getUserByHashedId(hashedId: string): Promise<User | null> {
    const result = await this.query(
      'SELECT * FROM users WHERE hashed_id = $1',
      [hashedId]
    );
    return result.rows[0] || null;
  }

  async deleteUser(userId: string): Promise<void> {
    await this.query('DELETE FROM users WHERE id = $1', [userId]);
  }

  // Profile operations
  async createProfile(userId: string, profileJson: Record<string, any>): Promise<Profile> {
    const result = await this.query(
      'INSERT INTO profiles (user_id, profile_json) VALUES ($1, $2) RETURNING *',
      [userId, JSON.stringify(profileJson)]
    );
    return result.rows[0];
  }

  async getLatestProfile(userId: string): Promise<Profile | null> {
    const result = await this.query(
      'SELECT * FROM profiles WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
      [userId]
    );
    return result.rows[0] || null;
  }

  // Query operations
  async createQuery(userId: string, prompt: string, profile: Record<string, any>): Promise<Query> {
    const result = await this.query(
      'INSERT INTO queries (user_id, prompt, profile) VALUES ($1, $2, $3) RETURNING *',
      [userId, prompt, JSON.stringify(profile)]
    );
    return result.rows[0];
  }

  async getQuery(queryId: string): Promise<Query | null> {
    const result = await this.query(
      'SELECT * FROM queries WHERE id = $1',
      [queryId]
    );
    return result.rows[0] || null;
  }

  // Answer operations
  async createAnswer(
    queryId: string,
    answerJson: Record<string, any>,
    rawText: string,
    tokensInput: number,
    tokensOutput: number
  ): Promise<AnswerRecord> {
    const result = await this.query(
      'INSERT INTO answers (query_id, answer_json, raw_text, tokens_input, tokens_output) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [queryId, JSON.stringify(answerJson), rawText, tokensInput, tokensOutput]
    );
    return result.rows[0];
  }

  async getAnswer(answerId: string): Promise<AnswerRecord | null> {
    const result = await this.query(
      'SELECT * FROM answers WHERE id = $1',
      [answerId]
    );
    return result.rows[0] || null;
  }

  // Source operations
  async createSources(answerId: string, sources: Omit<Source, 'id' | 'answer_id'>[]): Promise<Source[]> {
    if (sources.length === 0) return [];

    const values = sources.map((_, index) => 
      `($1, $${index * 5 + 2}, $${index * 5 + 3}, $${index * 5 + 4}, $${index * 5 + 5}, $${index * 5 + 6})`
    ).join(', ');

    const params = [answerId];
    sources.forEach(source => {
      params.push(source.url, source.domain, source.label, source.year, source.snippet);
    });

    const result = await this.query(
      `INSERT INTO sources (answer_id, url, domain, label, year, snippet) VALUES ${values} RETURNING *`,
      params
    );
    return result.rows;
  }

  // College operations
  async createCollege(college: Omit<College, 'id'>): Promise<College> {
    const result = await this.query(
      'INSERT INTO colleges (name, program, city, state, nirf_rank, nirf_year, fees_range, official_url) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
      [college.name, college.program, college.city, college.state, college.nirf_rank, college.nirf_year, college.fees_range, college.official_url]
    );
    return result.rows[0];
  }

  async searchColleges(query: string, limit: number = 10): Promise<College[]> {
    const result = await this.query(
      `SELECT * FROM colleges 
       WHERE name ILIKE $1 OR program ILIKE $1 OR city ILIKE $1 OR state ILIKE $1
       ORDER BY nirf_rank ASC NULLS LAST
       LIMIT $2`,
      [`%${query}%`, limit]
    );
    return result.rows;
  }

  async getTopColleges(limit: number = 50): Promise<College[]> {
    const result = await this.query(
      'SELECT * FROM colleges WHERE nirf_rank IS NOT NULL ORDER BY nirf_rank ASC LIMIT $1',
      [limit]
    );
    return result.rows;
  }

  // Feedback operations
  async createFeedback(answerId: string, userId: string | null, rating: 'up' | 'down', comment?: string): Promise<void> {
    await this.query(
      'INSERT INTO feedback (answer_id, user_id, rating, comment) VALUES ($1, $2, $3, $4)',
      [answerId, userId, rating, comment]
    );
  }

  // Analytics
  async getDailyStats(days: number = 7): Promise<any[]> {
    const result = await this.query(
      'SELECT * FROM daily_query_stats ORDER BY date DESC LIMIT $1',
      [days]
    );
    return result.rows;
  }

  async getPopularColleges(limit: number = 10): Promise<any[]> {
    const result = await this.query(
      'SELECT * FROM college_search_popularity LIMIT $1',
      [limit]
    );
    return result.rows;
  }

  // Batch operations for NIRF import
  async bulkInsertColleges(colleges: Omit<College, 'id'>[]): Promise<void> {
    if (colleges.length === 0) return;

    const values = colleges.map((_, index) => 
      `($${index * 8 + 1}, $${index * 8 + 2}, $${index * 8 + 3}, $${index * 8 + 4}, $${index * 8 + 5}, $${index * 8 + 6}, $${index * 8 + 7}, $${index * 8 + 8})`
    ).join(', ');

    const params: any[] = [];
    colleges.forEach(college => {
      params.push(
        college.name,
        college.program,
        college.city,
        college.state,
        college.nirf_rank,
        college.nirf_year,
        college.fees_range,
        college.official_url
      );
    });

    await this.query(
      `INSERT INTO colleges (name, program, city, state, nirf_rank, nirf_year, fees_range, official_url) 
       VALUES ${values} 
       ON CONFLICT DO NOTHING`,
      params
    );
  }

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      await this.query('SELECT 1');
      return true;
    } catch (error) {
      console.error('Database health check failed:', error);
      return false;
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

// Singleton instance
let db: Database | null = null;

export function getDatabase(): Database {
  if (!db) {
    db = new Database();
  }
  return db;
}

export default Database;

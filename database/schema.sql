-- Career Copilot Database Schema
-- PostgreSQL 14+

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at timestamptz DEFAULT now(),
  hashed_id text NOT NULL UNIQUE -- avoid storing PII for MVP
);

-- User profiles
CREATE TABLE profiles (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  profile_json jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- User queries
CREATE TABLE queries (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  prompt text NOT NULL,
  profile jsonb,
  created_at timestamptz DEFAULT now()
);

-- LLM answers
CREATE TABLE answers (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  query_id uuid REFERENCES queries(id) ON DELETE CASCADE,
  answer_json jsonb NOT NULL,
  raw_text text,
  tokens_input int DEFAULT 0,
  tokens_output int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Sources for answers
CREATE TABLE sources (
  id serial PRIMARY KEY,
  answer_id uuid REFERENCES answers(id) ON DELETE CASCADE,
  url text NOT NULL,
  domain text,
  label text,
  year text,
  snippet text
);

-- Colleges and programs (NIRF data)
CREATE TABLE colleges (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  program text,
  city text,
  state text,
  nirf_rank int,
  nirf_year int,
  fees_range text,
  official_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Feedback on answers
CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  answer_id uuid REFERENCES answers(id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  rating text CHECK (rating IN ('up', 'down')),
  comment text,
  created_at timestamptz DEFAULT now()
);

-- Search cache metadata (Redis handles actual caching)
CREATE TABLE search_cache_metadata (
  id serial PRIMARY KEY,
  cache_key text UNIQUE NOT NULL,
  query text NOT NULL,
  provider text NOT NULL,
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL
);

-- Admin logs
CREATE TABLE admin_logs (
  id serial PRIMARY KEY,
  action text NOT NULL,
  details jsonb,
  admin_id text,
  created_at timestamptz DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_users_hashed_id ON users(hashed_id);
CREATE INDEX idx_profiles_user_id ON profiles(user_id);
CREATE INDEX idx_queries_user_id ON queries(user_id);
CREATE INDEX idx_queries_created_at ON queries(created_at DESC);
CREATE INDEX idx_answers_query_id ON answers(query_id);
CREATE INDEX idx_sources_answer_id ON sources(answer_id);
CREATE INDEX idx_colleges_name ON colleges(name);
CREATE INDEX idx_colleges_nirf_rank ON colleges(nirf_rank) WHERE nirf_rank IS NOT NULL;
CREATE INDEX idx_colleges_state ON colleges(state);
CREATE INDEX idx_feedback_answer_id ON feedback(answer_id);
CREATE INDEX idx_search_cache_expires ON search_cache_metadata(expires_at);

-- GIN indexes for JSONB columns
CREATE INDEX idx_profiles_json ON profiles USING gin(profile_json);
CREATE INDEX idx_queries_profile ON queries USING gin(profile);
CREATE INDEX idx_answers_json ON answers USING gin(answer_json);

-- Optional: Enable pgvector for future semantic search
-- CREATE EXTENSION IF NOT EXISTS vector;
-- ALTER TABLE colleges ADD COLUMN embedding vector(1536);
-- CREATE INDEX idx_colleges_embedding ON colleges USING ivfflat (embedding vector_cosine_ops);

-- Functions and triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_colleges_updated_at 
    BEFORE UPDATE ON colleges 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Views for analytics
CREATE VIEW daily_query_stats AS
SELECT 
    DATE(created_at) as date,
    COUNT(*) as total_queries,
    COUNT(DISTINCT user_id) as unique_users
FROM queries 
GROUP BY DATE(created_at)
ORDER BY date DESC;

CREATE VIEW college_search_popularity AS
SELECT 
    c.name,
    c.state,
    COUNT(s.id) as mention_count
FROM colleges c
LEFT JOIN sources s ON s.url ILIKE '%' || LOWER(c.name) || '%'
GROUP BY c.id, c.name, c.state
ORDER BY mention_count DESC;

-- Sample data cleanup function
CREATE OR REPLACE FUNCTION cleanup_old_data()
RETURNS void AS $$
BEGIN
    -- Clean up old search cache metadata
    DELETE FROM search_cache_metadata WHERE expires_at < now();
    
    -- Clean up anonymous user data older than 90 days
    DELETE FROM users 
    WHERE created_at < now() - interval '90 days' 
    AND hashed_id LIKE 'anon-%';
    
    -- Log cleanup
    INSERT INTO admin_logs (action, details) 
    VALUES ('cleanup_old_data', jsonb_build_object('timestamp', now()));
END;
$$ language 'plpgsql';

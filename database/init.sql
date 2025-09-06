-- Database initialization script
-- This runs after schema.sql during Docker container setup

-- Insert some basic configuration data
INSERT INTO admin_logs (action, details) VALUES 
('database_init', '{"message": "Database initialized successfully", "timestamp": "' || now() || '"}');

-- Create indexes for better performance (if not already in schema.sql)
-- These are additional performance optimizations

-- Index for faster text search on college names
CREATE INDEX IF NOT EXISTS idx_colleges_name_gin ON colleges USING gin(to_tsvector('english', name));

-- Index for faster location-based searches
CREATE INDEX IF NOT EXISTS idx_colleges_location ON colleges(state, city);

-- Index for ranking-based queries
CREATE INDEX IF NOT EXISTS idx_colleges_ranking ON colleges(nirf_year DESC, nirf_rank ASC) WHERE nirf_rank IS NOT NULL;

-- Composite index for common query patterns
CREATE INDEX IF NOT EXISTS idx_colleges_program_state ON colleges(program, state) WHERE program IS NOT NULL;

-- Index for feedback analysis
CREATE INDEX IF NOT EXISTS idx_feedback_rating_created ON feedback(rating, created_at DESC);

-- Index for query analysis
CREATE INDEX IF NOT EXISTS idx_queries_created_user ON queries(created_at DESC, user_id);

-- Create a function to clean up old cache metadata
CREATE OR REPLACE FUNCTION cleanup_expired_cache()
RETURNS void AS $$
BEGIN
    DELETE FROM search_cache_metadata WHERE expires_at < now();
    
    -- Log the cleanup
    INSERT INTO admin_logs (action, details) 
    VALUES ('cache_cleanup', jsonb_build_object(
        'cleaned_at', now(),
        'expired_entries_removed', 'automatic_cleanup'
    ));
END;
$$ LANGUAGE plpgsql;

-- Set up automatic cleanup (this would typically be done via cron in production)
-- For now, we'll just create the function

-- Create a view for popular search terms (would need to track search queries)
CREATE OR REPLACE VIEW popular_search_terms AS
SELECT 
    prompt,
    COUNT(*) as search_count,
    MAX(created_at) as last_searched
FROM queries
WHERE created_at > now() - interval '30 days'
GROUP BY prompt
HAVING COUNT(*) > 1
ORDER BY search_count DESC, last_searched DESC
LIMIT 20;

-- Create a view for system health metrics
CREATE OR REPLACE VIEW system_health_metrics AS
SELECT 
    'queries_today' as metric,
    COUNT(*)::text as value
FROM queries 
WHERE created_at >= CURRENT_DATE

UNION ALL

SELECT 
    'active_users_today' as metric,
    COUNT(DISTINCT user_id)::text as value
FROM queries 
WHERE created_at >= CURRENT_DATE

UNION ALL

SELECT 
    'total_colleges' as metric,
    COUNT(*)::text as value
FROM colleges

UNION ALL

SELECT 
    'feedback_positive_ratio' as metric,
    ROUND(
        (COUNT(*) FILTER (WHERE rating = 'up')::decimal / 
         NULLIF(COUNT(*), 0) * 100), 2
    )::text || '%' as value
FROM feedback
WHERE created_at > now() - interval '7 days';

-- Sample trigger for updating search statistics
CREATE OR REPLACE FUNCTION update_search_stats()
RETURNS TRIGGER AS $$
BEGIN
    -- This could track search patterns, popular terms, etc.
    -- For now, just log the search
    INSERT INTO admin_logs (action, details)
    VALUES ('search_performed', jsonb_build_object(
        'user_id', NEW.user_id,
        'prompt_length', length(NEW.prompt),
        'timestamp', NEW.created_at
    ));
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach the trigger to queries table
DROP TRIGGER IF EXISTS search_stats_trigger ON queries;
CREATE TRIGGER search_stats_trigger
    AFTER INSERT ON queries
    FOR EACH ROW
    EXECUTE FUNCTION update_search_stats();

-- Insert completion log
INSERT INTO admin_logs (action, details) VALUES 
('database_init_complete', '{"message": "Database initialization completed", "timestamp": "' || now() || '"}');

COMMIT;

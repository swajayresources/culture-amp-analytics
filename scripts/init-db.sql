-- Culture Amp Analytics Dashboard - Database Initialization Script
-- This script sets up the initial database configuration

-- Create database if it doesn't exist
SELECT 'CREATE DATABASE culture_amp_analytics'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'culture_amp_analytics')\gexec

-- Create test database if it doesn't exist
SELECT 'CREATE DATABASE culture_amp_analytics_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'culture_amp_analytics_test')\gexec

-- Connect to the main database
\c culture_amp_analytics;

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create indexes for better performance (will be managed by Prisma migrations)
-- These are additional performance optimizations

-- Text search indexes for surveys and questions
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_surveys_title_search ON surveys USING gin(to_tsvector('english', title));
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_surveys_description_search ON surveys USING gin(to_tsvector('english', description));

-- Partial indexes for active surveys
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_surveys_published ON surveys(created_at) WHERE status = 'PUBLISHED';

-- Composite indexes for analytics queries
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_responses_survey_completed ON responses(survey_id, completed_at);
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_answers_response_question ON answers(response_id, question_id);

-- User performance indexes
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_email_active ON users(email) WHERE role != 'INACTIVE';

-- Set up row level security (if needed in the future)
-- ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Performance settings for analytics workloads
-- These can be adjusted based on your hardware
ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements';
ALTER SYSTEM SET track_activity_query_size = 2048;
ALTER SYSTEM SET pg_stat_statements.track = 'all';

-- Reload configuration
SELECT pg_reload_conf();

-- Create a function for updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Note: Triggers will be created by Prisma migrations
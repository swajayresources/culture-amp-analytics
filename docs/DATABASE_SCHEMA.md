# Database Schema Documentation

## Overview

This document describes the comprehensive database schema for the Culture Amp Analytics Dashboard, designed for production-ready employee survey analytics with enterprise-grade features including multi-tenancy, hierarchical organizations, real-time analytics, AI insights, and comprehensive audit trails.

## 🏗️ Architecture Principles

- **Multi-tenant Architecture**: Complete organization isolation with row-level security
- **Hierarchical Data**: Departments use materialized path for efficient tree queries
- **Event Sourcing**: Comprehensive audit logging for compliance (GDPR, SOX)
- **Performance Optimized**: Strategic indexing for analytical workloads
- **AI-Ready**: JSONB fields optimized for AI/ML data processing
- **Survey.js Compatible**: Native support for Survey.js question schemas
- **GDPR Compliant**: Data retention policies and user consent tracking

## 📊 Schema Overview

```mermaid
erDiagram
    Organization ||--o{ Department : contains
    Organization ||--o{ User : employs
    Organization ||--o{ Survey : creates
    Department ||--o{ User : assigns
    Department ||--o{ Department : "parent/child"
    User ||--o{ Survey : creates
    User ||--o{ SurveyResponse : submits
    Survey ||--o{ SurveyResponse : collects
    Survey ||--o{ SurveyAnalytics : analyzes
    Survey ||--o{ AIInsight : generates
    SurveyTemplate ||--o{ Survey : instantiates
```

## 🗂️ Core Entities

### Organizations
```sql
CREATE TABLE "organizations" (
    "id" UUID PRIMARY KEY,
    "name" VARCHAR(255) NOT NULL,
    "domain" VARCHAR(255) UNIQUE NOT NULL,
    "industry" VARCHAR(100),
    "size" OrganizationSize,
    "country" CHAR(2),
    "timezone" VARCHAR(50) DEFAULT 'UTC',
    "subscription_tier" SubscriptionTier DEFAULT 'BASIC',
    "settings" JSONB DEFAULT '{}',
    -- Audit fields
    "is_active" BOOLEAN DEFAULT true,
    "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Key Features:**
- **Multi-tenancy**: Each organization is completely isolated
- **Global Support**: Timezone and country fields for international deployments
- **Subscription Tiers**: Support for different feature sets (BASIC/PRO/ENTERPRISE)
- **Extensible Settings**: JSONB for organization-specific configurations

### Departments (Hierarchical Structure)
```sql
CREATE TABLE "departments" (
    "id" UUID PRIMARY KEY,
    "organization_id" UUID REFERENCES "organizations"("id"),
    "parent_id" UUID REFERENCES "departments"("id"),
    "name" VARCHAR(255) NOT NULL,
    "level" INTEGER DEFAULT 0 CHECK (level >= 0),
    "path" VARCHAR(1000) NOT NULL, -- Materialized path: /engineering/frontend
    "is_active" BOOLEAN DEFAULT true
);
```

**Key Features:**
- **Materialized Path**: Enables efficient hierarchical queries
- **Flexible Depth**: Support for unlimited organizational levels
- **Path-based Queries**: Fast subtree and ancestor queries

**Example Hierarchy:**
```
/engineering                    (level: 0)
/engineering/frontend          (level: 1)
/engineering/backend           (level: 1)
/engineering/backend/api       (level: 2)
```

### Users (Role-based Access Control)
```sql
CREATE TABLE "users" (
    "id" UUID PRIMARY KEY,
    "organization_id" UUID REFERENCES "organizations"("id"),
    "department_id" UUID REFERENCES "departments"("id"),
    "email" VARCHAR(255) UNIQUE NOT NULL,
    "role" UserRole DEFAULT 'EMPLOYEE',
    "manager_id" UUID REFERENCES "users"("id"),
    "employee_id" VARCHAR(50) UNIQUE,
    "preferences" JSONB DEFAULT '{}',
    "is_active" BOOLEAN DEFAULT true
);
```

**Role Hierarchy:**
- `SUPER_ADMIN`: Platform administration
- `ORG_ADMIN`: Full organization access
- `HR_ADMIN`: HR-specific survey management
- `MANAGER`: Team survey access
- `EMPLOYEE`: Individual survey participation
- `READONLY`: View-only access

## 📋 Survey System

### Survey Templates
```sql
CREATE TABLE "survey_templates" (
    "id" UUID PRIMARY KEY,
    "organization_id" UUID REFERENCES "organizations"("id"),
    "name" VARCHAR(255) NOT NULL,
    "category" SurveyCategory NOT NULL,
    "question_schema" JSONB NOT NULL, -- Survey.js compatible
    "default_settings" JSONB DEFAULT '{}',
    "is_public" BOOLEAN DEFAULT false, -- Share across organizations
    "version" INTEGER DEFAULT 1
);
```

**Survey Categories:**
- `ENGAGEMENT`: Employee engagement surveys
- `CULTURE`: Company culture assessments
- `ONBOARDING`: New hire experience
- `EXIT`: Exit interviews
- `PERFORMANCE`: Performance reviews
- `WELLBEING`: Employee wellness
- `DIVERSITY_INCLUSION`: D&I assessments
- `FEEDBACK_360`: 360-degree feedback
- `PULSE`: Quick pulse surveys
- `CUSTOM`: Custom survey types

### Surveys
```sql
CREATE TABLE "surveys" (
    "id" UUID PRIMARY KEY,
    "organization_id" UUID REFERENCES "organizations"("id"),
    "template_id" UUID REFERENCES "survey_templates"("id"),
    "title" VARCHAR(255) NOT NULL,
    "category" SurveyCategory NOT NULL,
    "status" SurveyStatus DEFAULT 'DRAFT',
    "question_schema" JSONB NOT NULL, -- Survey.js format
    "launch_date" TIMESTAMP WITH TIME ZONE,
    "close_date" TIMESTAMP WITH TIME ZONE,
    "is_anonymous" BOOLEAN DEFAULT false,
    "allow_multiple" BOOLEAN DEFAULT false
);
```

**Survey Status Flow:**
```
DRAFT → SCHEDULED → ACTIVE → PAUSED → CLOSED → ARCHIVED
```

### Survey Responses
```sql
CREATE TABLE "survey_responses" (
    "id" UUID PRIMARY KEY,
    "survey_id" UUID REFERENCES "surveys"("id"),
    "user_id" UUID REFERENCES "users"("id"), -- NULL for anonymous
    "session_id" VARCHAR(255) NOT NULL,
    "response_data" JSONB NOT NULL, -- Survey.js response format
    "status" ResponseStatus DEFAULT 'IN_PROGRESS',
    "completion_time" INTEGER, -- seconds
    "metadata" JSONB DEFAULT '{}' -- device info, referrer, etc.
);
```

**Response Status:**
- `NOT_STARTED`: Invited but not started
- `IN_PROGRESS`: Partially completed
- `COMPLETED`: Finished but not submitted
- `SUBMITTED`: Final submission
- `EXPIRED`: Expired before completion

## 📈 Analytics System

### Survey Analytics
```sql
CREATE TABLE "survey_analytics" (
    "id" UUID PRIMARY KEY,
    "survey_id" UUID UNIQUE REFERENCES "surveys"("id"),
    "total_invited" INTEGER DEFAULT 0,
    "total_started" INTEGER DEFAULT 0,
    "total_completed" INTEGER DEFAULT 0,
    "completion_rate" DECIMAL(5,2) DEFAULT 0,
    "average_completion_time" INTEGER DEFAULT 0,
    "responses_by_department" JSONB DEFAULT '{}',
    "responses_by_role" JSONB DEFAULT '{}',
    "response_distribution" JSONB DEFAULT '{}',
    "sentiment_scores" JSONB DEFAULT '{}',
    "key_insights" JSONB DEFAULT '[]',
    "last_calculated_at" TIMESTAMP WITH TIME ZONE
);
```

**Analytics Data Structure:**
```json
{
  "responses_by_department": {
    "engineering": 45,
    "marketing": 23,
    "hr": 12
  },
  "sentiment_scores": {
    "positive": 0.65,
    "negative": 0.15,
    "neutral": 0.20,
    "overall": "positive"
  },
  "response_distribution": {
    "job_satisfaction": {
      "1": 5, "2": 10, "3": 25, "4": 35, "5": 25,
      "average": 3.65
    }
  }
}
```

### AI Insights
```sql
CREATE TABLE "ai_insights" (
    "id" UUID PRIMARY KEY,
    "survey_id" UUID REFERENCES "surveys"("id"),
    "insight_type" InsightType NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "confidence" DECIMAL(3,2) CHECK (confidence >= 0 AND confidence <= 1),
    "priority" Priority DEFAULT 'MEDIUM',
    "actionable" BOOLEAN DEFAULT false,
    "recommended_actions" JSONB
);
```

**Insight Types:**
- `ENGAGEMENT_TREND`: Engagement score trends
- `SENTIMENT_ANALYSIS`: Text response sentiment
- `RESPONSE_PATTERN`: Response behavior patterns
- `DEMOGRAPHIC_INSIGHT`: Demographic correlations
- `ANOMALY_DETECTION`: Unusual response patterns
- `CORRELATION_ANALYSIS`: Cross-question correlations
- `PREDICTIVE_INSIGHT`: Predictive analytics

## 🔍 Performance Optimization

### Strategic Indexing

**Primary Indexes:**
```sql
-- Multi-column indexes for common query patterns
CREATE INDEX "idx_users_organization_active" ON "users" ("organization_id", "is_active");
CREATE INDEX "idx_surveys_organization_status" ON "surveys" ("organization_id", "status");
CREATE INDEX "idx_survey_responses_survey_status" ON "survey_responses" ("survey_id", "status");

-- Hierarchical queries
CREATE INDEX "idx_departments_organization_path" ON "departments" ("organization_id", "path");

-- Analytics queries
CREATE INDEX "idx_survey_responses_completed" ON "survey_responses" ("completed_at") WHERE "completed_at" IS NOT NULL;
```

**JSONB GIN Indexes:**
```sql
-- Efficient JSONB queries
CREATE INDEX "idx_survey_responses_data_gin" ON "survey_responses" USING GIN ("response_data");
CREATE INDEX "idx_survey_analytics_distribution_gin" ON "survey_analytics" USING GIN ("response_distribution");
CREATE INDEX "idx_ai_insights_data_gin" ON "ai_insights" USING GIN ("data");
```

**Text Search Indexes:**
```sql
-- Full-text search with trigram indexes
CREATE INDEX "idx_surveys_title_trgm" ON "surveys" USING GIN ("title" gin_trgm_ops);
CREATE INDEX "idx_users_name_trgm" ON "users" USING GIN (("first_name" || ' ' || "last_name") gin_trgm_ops);
```

### Materialized Views

**Survey Completion Rates:**
```sql
CREATE MATERIALIZED VIEW "mv_survey_completion_by_department" AS
SELECT
    s.organization_id,
    s.id as survey_id,
    d.name as department_name,
    COUNT(DISTINCT st.user_id) as invited_count,
    COUNT(DISTINCT CASE WHEN sr.status = 'SUBMITTED' THEN sr.user_id END) as completed_count,
    ROUND((completed_count::decimal / invited_count) * 100, 2) as completion_rate
FROM surveys s
JOIN survey_targets st ON s.id = st.survey_id
JOIN departments d ON st.department_id = d.id
LEFT JOIN survey_responses sr ON s.id = sr.survey_id
GROUP BY s.organization_id, s.id, d.name;
```

## 🔒 Security & Compliance

### Row Level Security (RLS)
```sql
-- Organization data isolation
CREATE POLICY "users_organization_isolation" ON "users"
    FOR ALL
    USING (organization_id = current_setting('app.current_organization_id')::uuid);

-- Survey response privacy
CREATE POLICY "survey_responses_organization_isolation" ON "survey_responses"
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM "surveys"
            WHERE "surveys"."id" = "survey_responses"."survey_id"
            AND "surveys"."organization_id" = current_setting('app.current_organization_id')::uuid
        )
    );
```

### Audit Trail
```sql
CREATE TABLE "audit_logs" (
    "id" UUID PRIMARY KEY,
    "organization_id" UUID REFERENCES "organizations"("id"),
    "user_id" UUID REFERENCES "users"("id"),
    "action" VARCHAR(100) NOT NULL, -- CREATE, UPDATE, DELETE, VIEW, EXPORT
    "entity_type" VARCHAR(100) NOT NULL,
    "entity_id" UUID,
    "changes" JSONB,
    "ip_address" INET,
    "user_agent" TEXT,
    "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### GDPR Compliance
```sql
CREATE TABLE "data_retention_policies" (
    "id" UUID PRIMARY KEY,
    "organization_id" UUID REFERENCES "organizations"("id"),
    "data_type" VARCHAR(100) NOT NULL, -- 'responses', 'analytics', 'audit_logs'
    "retention_days" INTEGER NOT NULL CHECK (retention_days > 0),
    "is_active" BOOLEAN DEFAULT true
);
```

## 🚀 Query Examples

### Common Analytics Queries

**Survey Completion Rate by Department:**
```sql
SELECT
    d.name as department,
    COUNT(DISTINCT sr.user_id) * 100.0 / COUNT(DISTINCT st.user_id) as completion_rate
FROM survey_targets st
JOIN departments d ON st.department_id = d.id
LEFT JOIN survey_responses sr ON st.survey_id = sr.survey_id AND st.user_id = sr.user_id
WHERE st.survey_id = $1
GROUP BY d.name;
```

**Sentiment Analysis by Question:**
```sql
SELECT
    question_key,
    AVG((response_data->question_key)::numeric) as avg_rating,
    COUNT(*) as response_count
FROM survey_responses sr
CROSS JOIN LATERAL jsonb_object_keys(sr.response_data) as question_key
WHERE sr.survey_id = $1
  AND jsonb_typeof(sr.response_data->question_key) = 'number'
GROUP BY question_key
ORDER BY avg_rating DESC;
```

**Response Trends Over Time:**
```sql
SELECT
    DATE_TRUNC('day', completed_at) as date,
    COUNT(*) as responses
FROM survey_responses
WHERE survey_id = $1
  AND completed_at IS NOT NULL
GROUP BY DATE_TRUNC('day', completed_at)
ORDER BY date;
```

**Department Hierarchy Query:**
```sql
-- Get all subdepartments under engineering
SELECT * FROM departments
WHERE path LIKE '/engineering%'
  AND organization_id = $1
ORDER BY path;
```

## 📋 Data Types & Constraints

### Custom Enums
```sql
-- Organization sizes
CREATE TYPE "OrganizationSize" AS ENUM (
  'STARTUP',     -- 1-50 employees
  'SMALL',       -- 51-200 employees
  'MEDIUM',      -- 201-1000 employees
  'LARGE',       -- 1001-5000 employees
  'ENTERPRISE'   -- 5000+ employees
);

-- User roles with hierarchical permissions
CREATE TYPE "UserRole" AS ENUM (
  'SUPER_ADMIN',    -- Platform administration
  'ORG_ADMIN',      -- Organization administration
  'HR_ADMIN',       -- HR-specific access
  'MANAGER',        -- Team management
  'EMPLOYEE',       -- Standard employee
  'READONLY'        -- View-only access
);
```

### Data Validation Constraints
```sql
-- Email format validation
CONSTRAINT "chk_email_format" CHECK (
  email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
),

-- Completion rate bounds
CONSTRAINT "chk_completion_rate" CHECK (
  completion_rate >= 0 AND completion_rate <= 100
),

-- Logical date constraints
CONSTRAINT "chk_dates_logical" CHECK (
  close_date IS NULL OR launch_date IS NULL OR close_date > launch_date
),

-- Survey analytics consistency
CONSTRAINT "chk_totals_logical" CHECK (
  total_started <= total_invited AND
  total_completed <= total_started
)
```

## 🔧 Maintenance Procedures

### Cleanup Functions
```sql
-- Remove expired cache entries
CREATE OR REPLACE FUNCTION cleanup_expired_cache()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM "analytics_cache" WHERE "expires_at" < NOW();
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Archive old audit logs based on retention policies
CREATE OR REPLACE FUNCTION archive_old_audit_logs()
RETURNS INTEGER AS $$
DECLARE
    policy RECORD;
    deleted_count INTEGER := 0;
    temp_count INTEGER;
BEGIN
    FOR policy IN
        SELECT organization_id, retention_days
        FROM data_retention_policies
        WHERE data_type = 'audit_logs' AND is_active = true
    LOOP
        DELETE FROM audit_logs
        WHERE organization_id = policy.organization_id
          AND created_at < NOW() - (policy.retention_days || ' days')::INTERVAL;

        GET DIAGNOSTICS temp_count = ROW_COUNT;
        deleted_count := deleted_count + temp_count;
    END LOOP;

    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;
```

### Performance Monitoring
```sql
-- View slow queries
SELECT
    query,
    calls,
    total_time,
    mean_time,
    rows
FROM pg_stat_statements
WHERE query LIKE '%survey%'
ORDER BY mean_time DESC
LIMIT 10;

-- Index usage statistics
SELECT
    schemaname,
    tablename,
    indexname,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY idx_scan DESC;
```

## 📚 Migration Strategy

### Version Control
- Each migration is numbered sequentially (`001_initial_schema.sql`)
- Migrations are idempotent and can be re-run safely
- Schema changes are tracked in `prisma_migrations` table

### Deployment Process
1. **Development**: Test migrations on local database
2. **Staging**: Validate with production-like data
3. **Production**: Apply during maintenance window
4. **Rollback**: Keep rollback scripts for each migration

This schema provides a solid foundation for a production-ready employee survey analytics platform with enterprise features, performance optimization, and compliance capabilities.
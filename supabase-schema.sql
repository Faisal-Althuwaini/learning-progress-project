-- ============================================
-- Supabase Schema for Udemy Progress Tracker
-- Run this in Supabase SQL Editor
-- ============================================

-- Enable UUID extension (usually already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- COURSES TABLE
-- ============================================
CREATE TABLE courses (
    id BIGSERIAL PRIMARY KEY,
    course_id VARCHAR(255) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    url VARCHAR(2048),
    total_lectures INTEGER NOT NULL DEFAULT 0,
    completed_lectures INTEGER NOT NULL DEFAULT 0,
    progress_percentage INTEGER NOT NULL DEFAULT 0,
    last_scraped_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for courses
CREATE INDEX idx_course_id ON courses(course_id);
CREATE INDEX idx_last_scraped ON courses(last_scraped_at DESC);

-- ============================================
-- SECTIONS TABLE
-- ============================================
CREATE TABLE sections (
    id BIGSERIAL PRIMARY KEY,
    course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    section_order INTEGER NOT NULL,
    total_lectures INTEGER NOT NULL DEFAULT 0,
    completed_lectures INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for sections
CREATE INDEX idx_section_course ON sections(course_id);
CREATE INDEX idx_section_order ON sections(section_order);

-- ============================================
-- LECTURES TABLE
-- ============================================
CREATE TABLE lectures (
    id BIGSERIAL PRIMARY KEY,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    lecture_order INTEGER NOT NULL,
    duration VARCHAR(50),
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for lectures
CREATE INDEX idx_lecture_section ON lectures(section_id);
CREATE INDEX idx_lecture_order ON lectures(lecture_order);
CREATE INDEX idx_lecture_completed ON lectures(completed);

-- ============================================
-- AUTO-UPDATE TIMESTAMPS TRIGGER
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_courses_updated_at
    BEFORE UPDATE ON courses
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sections_updated_at
    BEFORE UPDATE ON sections
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lectures_updated_at
    BEFORE UPDATE ON lectures
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- For now, allow all operations (no auth)
-- ============================================
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE lectures ENABLE ROW LEVEL SECURITY;

-- Allow anonymous access (for public use without auth)
CREATE POLICY "Allow all access to courses" ON courses FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to sections" ON sections FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to lectures" ON lectures FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- DATABASE FUNCTION: Get Statistics
-- ============================================
CREATE OR REPLACE FUNCTION get_stats()
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'totalCourses', (SELECT COUNT(*) FROM courses),
        'completedCourses', (SELECT COUNT(*) FROM courses WHERE progress_percentage = 100),
        'inProgressCourses', (SELECT COUNT(*) FROM courses WHERE progress_percentage > 0 AND progress_percentage < 100),
        'notStartedCourses', (SELECT COUNT(*) FROM courses WHERE progress_percentage = 0),
        'totalLectures', (SELECT COALESCE(SUM(total_lectures), 0) FROM courses),
        'completedLectures', (SELECT COALESCE(SUM(completed_lectures), 0) FROM courses),
        'averageProgress', (SELECT COALESCE(ROUND(AVG(progress_percentage)), 0) FROM courses)
    ) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- MIGRATION: Activity Log for Heatmap & Streak
-- Run this in Supabase SQL Editor
-- ============================================

CREATE TABLE IF NOT EXISTS activity_log (
    id BIGSERIAL PRIMARY KEY,
    activity_date DATE NOT NULL UNIQUE,
    syncs_count INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_date ON activity_log(activity_date DESC);

ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to activity_log" ON activity_log FOR ALL USING (true) WITH CHECK (true);

-- Replace upsert_course to also log daily activity
CREATE OR REPLACE FUNCTION upsert_course(
    p_course_id VARCHAR,
    p_title VARCHAR,
    p_url VARCHAR,
    p_total_lectures INTEGER,
    p_completed_lectures INTEGER,
    p_progress_percentage INTEGER,
    p_sections JSONB DEFAULT '[]'::JSONB
)
RETURNS JSON AS $$
DECLARE
    v_course_db_id BIGINT;
    v_section JSONB;
    v_section_db_id BIGINT;
    v_lecture JSONB;
    v_section_idx INTEGER := 0;
    v_lecture_idx INTEGER;
BEGIN
    -- Upsert course
    INSERT INTO courses (course_id, title, url, total_lectures, completed_lectures, progress_percentage, last_scraped_at)
    VALUES (p_course_id, p_title, p_url, p_total_lectures, p_completed_lectures, p_progress_percentage, NOW())
    ON CONFLICT (course_id)
    DO UPDATE SET
        title = EXCLUDED.title,
        url = EXCLUDED.url,
        total_lectures = EXCLUDED.total_lectures,
        completed_lectures = EXCLUDED.completed_lectures,
        progress_percentage = EXCLUDED.progress_percentage,
        last_scraped_at = NOW()
    RETURNING id INTO v_course_db_id;

    -- Delete existing sections (cascade will delete lectures)
    DELETE FROM sections WHERE course_id = v_course_db_id;

    -- Insert new sections and lectures
    FOR v_section IN SELECT * FROM jsonb_array_elements(p_sections)
    LOOP
        v_section_idx := v_section_idx + 1;

        INSERT INTO sections (course_id, title, section_order, total_lectures, completed_lectures)
        VALUES (
            v_course_db_id,
            v_section->>'title',
            v_section_idx,
            COALESCE((v_section->>'totalLectures')::INTEGER, 0),
            COALESCE((v_section->>'completedLectures')::INTEGER, 0)
        )
        RETURNING id INTO v_section_db_id;

        v_lecture_idx := 0;
        FOR v_lecture IN SELECT * FROM jsonb_array_elements(COALESCE(v_section->'lectures', '[]'::JSONB))
        LOOP
            v_lecture_idx := v_lecture_idx + 1;

            INSERT INTO lectures (section_id, title, lecture_order, duration, completed)
            VALUES (
                v_section_db_id,
                v_lecture->>'title',
                v_lecture_idx,
                v_lecture->>'duration',
                COALESCE((v_lecture->>'completed')::BOOLEAN, FALSE)
            );
        END LOOP;
    END LOOP;

    -- Log activity for heatmap / streak tracking
    INSERT INTO activity_log (activity_date, syncs_count)
    VALUES (CURRENT_DATE, 1)
    ON CONFLICT (activity_date)
    DO UPDATE SET syncs_count = activity_log.syncs_count + 1;

    RETURN json_build_object(
        'id', v_course_db_id,
        'courseId', p_course_id,
        'title', p_title,
        'url', p_url,
        'totalLectures', p_total_lectures,
        'completedLectures', p_completed_lectures,
        'progressPercentage', p_progress_percentage
    );
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- DAILY EMAIL REMINDER CRON JOB
-- Sends daily reminders for incomplete courses
-- ============================================

-- Enable required extensions for cron and HTTP requests
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule daily reminder at 9:00 AM UTC
-- Adjust the time as needed (cron format: minute hour day month weekday)
-- Examples:
--   '0 9 * * *'  = 9:00 AM UTC daily
--   '0 14 * * *' = 2:00 PM UTC daily (9 AM EST)
--   '0 7 * * 1-5' = 7:00 AM UTC weekdays only

SELECT cron.schedule(
    'daily-course-reminder',           -- Job name
    '0 9 * * *',                       -- Every day at 9:00 AM UTC
    $$
    SELECT net.http_post(
        url := current_setting('app.settings.supabase_url') || '/functions/v1/send-reminders',
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
        ),
        body := '{}'::jsonb
    );
    $$
);

-- ============================================
-- USEFUL CRON MANAGEMENT QUERIES
-- ============================================

-- View all scheduled jobs:
-- SELECT * FROM cron.job;

-- View job run history:
-- SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;

-- Unschedule a job:
-- SELECT cron.unschedule('daily-course-reminder');

-- Update job schedule (unschedule first, then reschedule):
-- SELECT cron.unschedule('daily-course-reminder');
-- SELECT cron.schedule('daily-course-reminder', '0 14 * * *', $$ ... $$);

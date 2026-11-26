-- ==============================================================================
-- GETFIT AI PERSONAL FITNESS PLATFORM - SUPABASE POSTGRESQL SCHEMA
-- Supports full user isolation, Row-Level Security (RLS), and indexing.
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name VARCHAR(255) NOT NULL,
    age INTEGER DEFAULT 25,
    height NUMERIC(5,2) DEFAULT 175,
    weight NUMERIC(5,2) DEFAULT 70,
    gender VARCHAR(50) DEFAULT 'male',
    goal VARCHAR(50) DEFAULT 'muscle_gain',
    avatar TEXT DEFAULT '',
    background_image TEXT DEFAULT '/default-bg.jpg',
    target_calories INTEGER DEFAULT 2300,
    target_protein INTEGER DEFAULT 150,
    target_carbs INTEGER DEFAULT 260,
    target_fat INTEGER DEFAULT 65,
    target_steps INTEGER DEFAULT 10000,
    target_water INTEGER DEFAULT 3500,
    notifications_enabled INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. MEALS TABLE
CREATE TABLE IF NOT EXISTS meals (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    meal_type VARCHAR(50) NOT NULL,
    food_name TEXT NOT NULL,
    portion_size TEXT DEFAULT '1 serving',
    calories NUMERIC(8,2) NOT NULL,
    protein NUMERIC(8,2) NOT NULL,
    carbs NUMERIC(8,2) NOT NULL,
    fat NUMERIC(8,2) NOT NULL,
    fiber NUMERIC(8,2) DEFAULT 0,
    image_url TEXT DEFAULT '',
    confidence NUMERIC(5,2) DEFAULT 95,
    date VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. STEPS TABLE
CREATE TABLE IF NOT EXISTS steps (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date VARCHAR(50) NOT NULL,
    steps_count INTEGER DEFAULT 0,
    target_steps INTEGER DEFAULT 10000,
    distance_km NUMERIC(6,2) DEFAULT 0,
    calories_burned NUMERIC(8,2) DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_steps_user_date UNIQUE(user_id, date)
);

-- 5. WATER LOGS TABLE
CREATE TABLE IF NOT EXISTS water_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date VARCHAR(50) NOT NULL,
    amount_ml INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 6. WORKOUTS TABLE (Weekly routine)
CREATE TABLE IF NOT EXISTS workouts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day_of_week VARCHAR(50) NOT NULL,
    title TEXT NOT NULL,
    is_rest_day INTEGER DEFAULT 0,
    notes TEXT DEFAULT ''
);

-- 7. WORKOUT EXERCISES TABLE
CREATE TABLE IF NOT EXISTS workout_exercises (
    id SERIAL PRIMARY KEY,
    workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    target_sets INTEGER DEFAULT 3,
    target_reps INTEGER DEFAULT 10,
    weight_kg NUMERIC(6,2) DEFAULT 0,
    rest_seconds INTEGER DEFAULT 60,
    notes TEXT DEFAULT '',
    order_idx INTEGER DEFAULT 0
);

-- 8. WORKOUT LOGS TABLE
CREATE TABLE IF NOT EXISTS workout_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date VARCHAR(50) NOT NULL,
    workout_title TEXT NOT NULL,
    completed INTEGER DEFAULT 1,
    duration_minutes INTEGER DEFAULT 45,
    calories_burned NUMERIC(8,2) DEFAULT 300,
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 9. REMINDERS TABLE
CREATE TABLE IF NOT EXISTS reminders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    time VARCHAR(50) NOT NULL,
    date VARCHAR(50) DEFAULT '',
    repeat_frequency VARCHAR(50) DEFAULT 'daily',
    notification_type VARCHAR(50) DEFAULT 'browser',
    is_active INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 10. REMINDER COMPLETIONS TABLE
CREATE TABLE IF NOT EXISTS reminder_completions (
    id SERIAL PRIMARY KEY,
    reminder_id INTEGER NOT NULL REFERENCES reminders(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date VARCHAR(50) NOT NULL,
    completed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_reminder_completion UNIQUE(reminder_id, user_id, date)
);

-- 11. BODY PROGRESS TABLE
CREATE TABLE IF NOT EXISTS body_progress (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date VARCHAR(50) NOT NULL,
    image_url TEXT NOT NULL,
    weight_kg NUMERIC(6,2) DEFAULT 0,
    posture_notes TEXT DEFAULT '',
    muscle_notes TEXT DEFAULT '',
    shape_notes TEXT DEFAULT '',
    ai_report TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 12. NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'system',
    is_read INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 13. WEIGHT LOGS TABLE
CREATE TABLE IF NOT EXISTS weight_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    weight_kg NUMERIC(6,2) NOT NULL,
    date VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- INDEXES FOR HIGH-SPEED LOOKUPS & MOBILE SYNCHRONIZATION
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_meals_user_date ON meals(user_id, date);
CREATE INDEX IF NOT EXISTS idx_steps_user_date ON steps(user_id, date);
CREATE INDEX IF NOT EXISTS idx_water_user_date ON water_logs(user_id, date);
CREATE INDEX IF NOT EXISTS idx_workouts_user ON workouts(user_id);
CREATE INDEX IF NOT EXISTS idx_workout_exercises ON workout_exercises(workout_id);
CREATE INDEX IF NOT EXISTS idx_workout_logs_user_date ON workout_logs(user_id, date);
CREATE INDEX IF NOT EXISTS idx_reminders_user ON reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_body_progress_user ON body_progress(user_id, date);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_weight_logs_user ON weight_logs(user_id, date);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Enables complete user-level privacy
-- ==============================================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE water_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminder_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE body_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE weight_logs ENABLE ROW LEVEL SECURITY;

-- Note: When the backend connects using the standard connection string or service role key,
-- it operates with full access while enforcing user_id scoping at the application layer.
-- For direct Supabase client queries, these policies enforce auth.uid() access:
CREATE POLICY "Users can access their own record" ON users
    FOR ALL USING (auth.uid()::text = id::text OR auth.role() = 'service_role');

CREATE POLICY "Users can access their own meals" ON meals
    FOR ALL USING (auth.uid()::text = user_id::text OR auth.role() = 'service_role');

CREATE POLICY "Users can access their own steps" ON steps
    FOR ALL USING (auth.uid()::text = user_id::text OR auth.role() = 'service_role');

CREATE POLICY "Users can access their own water" ON water_logs
    FOR ALL USING (auth.uid()::text = user_id::text OR auth.role() = 'service_role');

CREATE POLICY "Users can access their own workouts" ON workouts
    FOR ALL USING (auth.uid()::text = user_id::text OR auth.role() = 'service_role');

CREATE POLICY "Users can access their own workout logs" ON workout_logs
    FOR ALL USING (auth.uid()::text = user_id::text OR auth.role() = 'service_role');

CREATE POLICY "Users can access their own reminders" ON reminders
    FOR ALL USING (auth.uid()::text = user_id::text OR auth.role() = 'service_role');

CREATE POLICY "Users can access their own body progress" ON body_progress
    FOR ALL USING (auth.uid()::text = user_id::text OR auth.role() = 'service_role');

CREATE POLICY "Users can access their own notifications" ON notifications
    FOR ALL USING (auth.uid()::text = user_id::text OR auth.role() = 'service_role');

CREATE POLICY "Users can access their own weight logs" ON weight_logs
    FOR ALL USING (auth.uid()::text = user_id::text OR auth.role() = 'service_role');

-- ==============================================================================
-- STORAGE BUCKET INITIALIZATION (Supabase Storage)
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('getfit-media', 'getfit-media', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public Read Access for GETFIT Media" ON storage.objects
    FOR SELECT USING (bucket_id = 'getfit-media');

CREATE POLICY "Authenticated Upload Access for GETFIT Media" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'getfit-media');

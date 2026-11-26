import sqlite3 from 'sqlite3';
import { Pool } from 'pg';
import path from 'path';
import fs from 'fs';

// Determine Database Engine: PostgreSQL (Supabase/Cloud) or SQLite (Local)
const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
export const isPostgres = Boolean(databaseUrl);

let pgPool: Pool | null = null;
let sqliteDb: sqlite3.Database | null = null;

if (isPostgres) {
  console.log('🐘 Initializing PostgreSQL Cloud Database connection...');
  pgPool = new Pool({
    connectionString: databaseUrl,
    ssl: databaseUrl?.includes('localhost') ? false : { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });

  pgPool.on('error', (err) => {
    console.error('Unexpected PostgreSQL Pool Error:', err);
  });
} else {
  console.log('📁 Initializing local SQLite database...');
  const dbDir = path.resolve(__dirname, '..', 'data');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  const dbPath = path.join(dbDir, 'getfit.db');
  sqliteDb = new sqlite3.Database(dbPath);
  sqliteDb.run('PRAGMA foreign_keys = ON');
}

/**
 * Normalizes SQL from SQLite convention ('?') to PostgreSQL convention ('$1', '$2', ...)
 * and handles dialect variations.
 */
function normalizeSql(sql: string): string {
  if (!isPostgres) return sql;

  let paramIndex = 1;
  let converted = sql
    .replace(/\?/g, () => `$${paramIndex++}`)
    .replace(/datetime\('now'\)/gi, 'CURRENT_TIMESTAMP');

  // If INSERT statement without RETURNING, append RETURNING id for lastID compatibility
  const trimmed = converted.trim();
  if (/^INSERT\s+INTO/i.test(trimmed) && !/RETURNING/i.test(trimmed)) {
    converted = `${trimmed} RETURNING id`;
  }

  return converted;
}

export async function dbRun(
  sql: string,
  params: any[] = []
): Promise<{ lastID: number; changes: number }> {
  if (isPostgres && pgPool) {
    const query = normalizeSql(sql);
    const result = await pgPool.query(query, params);
    const lastID = result.rows && result.rows[0]?.id ? Number(result.rows[0].id) : 0;
    return {
      lastID,
      changes: result.rowCount || 0
    };
  }

  return new Promise((resolve, reject) => {
    if (!sqliteDb) return reject(new Error('SQLite DB not initialized'));
    sqliteDb.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

export async function dbGet<T = any>(
  sql: string,
  params: any[] = []
): Promise<T | undefined> {
  if (isPostgres && pgPool) {
    const query = normalizeSql(sql);
    const result = await pgPool.query(query, params);
    return result.rows[0] as T;
  }

  return new Promise((resolve, reject) => {
    if (!sqliteDb) return reject(new Error('SQLite DB not initialized'));
    sqliteDb.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row as T);
    });
  });
}

export async function dbAll<T = any>(
  sql: string,
  params: any[] = []
): Promise<T[]> {
  if (isPostgres && pgPool) {
    const query = normalizeSql(sql);
    const result = await pgPool.query(query, params);
    return (result.rows || []) as T[];
  }

  return new Promise((resolve, reject) => {
    if (!sqliteDb) return reject(new Error('SQLite DB not initialized'));
    sqliteDb.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows as T[]);
    });
  });
}

export async function initDb() {
  if (isPostgres && pgPool) {
    try {
      const client = await pgPool.connect();
      const res = await client.query('SELECT NOW() as current_time');
      console.log('✅ Connected to Cloud PostgreSQL (Supabase) at:', res.rows[0]?.current_time);
      client.release();
    } catch (err: any) {
      console.error('❌ Failed to connect to PostgreSQL database:', err.message);
      throw err;
    }
    return;
  }

  // SQLite Schema Initialization for local development
  await dbRun(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      age INTEGER DEFAULT 25,
      height REAL DEFAULT 175,
      weight REAL DEFAULT 70,
      gender TEXT DEFAULT 'male',
      goal TEXT DEFAULT 'muscle_gain',
      avatar TEXT DEFAULT '',
      background_image TEXT DEFAULT '/default-bg.jpg',
      target_calories INTEGER DEFAULT 2300,
      target_protein INTEGER DEFAULT 150,
      target_carbs INTEGER DEFAULT 260,
      target_fat INTEGER DEFAULT 65,
      target_steps INTEGER DEFAULT 10000,
      target_water INTEGER DEFAULT 3500,
      notifications_enabled INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS meals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      meal_type TEXT NOT NULL,
      food_name TEXT NOT NULL,
      portion_size TEXT DEFAULT '1 serving',
      calories REAL NOT NULL,
      protein REAL NOT NULL,
      carbs REAL NOT NULL,
      fat REAL NOT NULL,
      fiber REAL DEFAULT 0,
      image_url TEXT DEFAULT '',
      confidence REAL DEFAULT 95,
      date TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS steps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      steps_count INTEGER DEFAULT 0,
      target_steps INTEGER DEFAULT 10000,
      distance_km REAL DEFAULT 0,
      calories_burned REAL DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(user_id, date),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS water_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      amount_ml INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS workouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      day_of_week TEXT NOT NULL,
      title TEXT NOT NULL,
      is_rest_day INTEGER DEFAULT 0,
      notes TEXT DEFAULT '',
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS workout_exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workout_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      target_sets INTEGER DEFAULT 3,
      target_reps INTEGER DEFAULT 10,
      weight_kg REAL DEFAULT 0,
      rest_seconds INTEGER DEFAULT 60,
      notes TEXT DEFAULT '',
      order_idx INTEGER DEFAULT 0,
      FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE
    );
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS workout_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      workout_title TEXT NOT NULL,
      completed INTEGER DEFAULT 1,
      duration_minutes INTEGER DEFAULT 45,
      calories_burned REAL DEFAULT 300,
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      time TEXT NOT NULL,
      date TEXT DEFAULT '',
      repeat_frequency TEXT DEFAULT 'daily',
      notification_type TEXT DEFAULT 'browser',
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS reminder_completions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reminder_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      completed_at TEXT DEFAULT (datetime('now')),
      UNIQUE(reminder_id, user_id, date),
      FOREIGN KEY (reminder_id) REFERENCES reminders(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS body_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      image_url TEXT NOT NULL,
      weight_kg REAL DEFAULT 0,
      posture_notes TEXT DEFAULT '',
      muscle_notes TEXT DEFAULT '',
      shape_notes TEXT DEFAULT '',
      ai_report TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT DEFAULT 'system',
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS weight_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      weight_kg REAL NOT NULL,
      date TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  console.log('✅ SQLite Database schema initialized successfully');
}

export default sqliteDb;

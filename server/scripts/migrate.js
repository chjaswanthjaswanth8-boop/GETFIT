/**
 * GETFIT - Automated SQLite to Supabase PostgreSQL Migration Utility
 *
 * Usage:
 *   node scripts/migrate.js [DATABASE_URL]
 *   Or set DATABASE_URL in .env
 *
 * This script exports all records from SQLite (server/data/getfit.db)
 * and safely inserts them into Supabase PostgreSQL, preserving:
 * - Exact user IDs & credentials (hashes)
 * - Relational foreign keys (workouts -> exercises, users -> meals/steps/water)
 * - Timestamps & exact measurements
 * - Sequence counters for future AUTOINCREMENT
 */

const sqlite3 = require('sqlite3');
const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const sqlitePath = path.resolve(__dirname, '..', 'data', 'getfit.db');

if (!fs.existsSync(sqlitePath)) {
  console.error(`❌ SQLite database not found at ${sqlitePath}`);
  process.exit(1);
}

const targetUrl = process.argv[2] || process.env.DATABASE_URL;

if (!targetUrl) {
  console.log(`
ℹ️  No DATABASE_URL provided.
   You can run this migration with your Supabase Connection String:
   node scripts/migrate.js "postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres"

   Generating offline SQL backup instead...
`);
}

const sqliteDb = new sqlite3.Database(sqlitePath);

function readSqlite(table) {
  return new Promise((resolve, reject) => {
    sqliteDb.all(`SELECT * FROM ${table}`, (err, rows) => {
      if (err) return reject(err);
      resolve(rows || []);
    });
  });
}

// Ordered strictly to satisfy Foreign Key constraints
const TABLES = [
  'users',
  'workouts',
  'workout_exercises',
  'meals',
  'steps',
  'water_logs',
  'workout_logs',
  'reminders',
  'reminder_completions',
  'body_progress',
  'notifications',
  'weight_logs'
];

async function run() {
  console.log('📦 Reading existing data from local SQLite (getfit.db)...');

  const dataset = {};
  for (const table of TABLES) {
    try {
      dataset[table] = await readSqlite(table);
      console.log(`   - ${table}: ${dataset[table].length} records found`);
    } catch (e) {
      console.log(`   - ${table}: (table empty or skipped: ${e.message})`);
      dataset[table] = [];
    }
  }

  // 1. Generate offline SQL file for copy-pasting into Supabase SQL Editor
  const backupSqlPath = path.resolve(__dirname, '..', 'data', 'supabase_data_import.sql');
  let sqlContent = `-- GETFIT SQLITE DATA EXPORT FOR SUPABASE POSTGRESQL\n-- Generated on: ${new Date().toISOString()}\n\n`;
  sqlContent += `BEGIN;\nSET CONSTRAINTS ALL DEFERRED;\n\n`;

  for (const table of TABLES) {
    const rows = dataset[table];
    if (!rows || rows.length === 0) continue;

    sqlContent += `-- Table: ${table} (${rows.length} rows)\n`;
    for (const row of rows) {
      const cols = Object.keys(row);
      const vals = cols.map(c => {
        const val = row[c];
        if (val === null || val === undefined) return 'NULL';
        if (typeof val === 'number') return val;
        // Escape single quotes for SQL
        return `'${String(val).replace(/'/g, "''")}'`;
      });

      sqlContent += `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${vals.join(', ')}) ON CONFLICT DO NOTHING;\n`;
    }
    sqlContent += `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 1));\n\n`;
  }

  sqlContent += `COMMIT;\n`;
  fs.writeFileSync(backupSqlPath, sqlContent, 'utf8');
  console.log(`\n💾 Offline SQL import script saved to:`);
  console.log(`   ${backupSqlPath}`);
  console.log(`   (You can open Supabase -> SQL Editor and paste this file anytime!)`);

  // 2. Direct online migration if DATABASE_URL is available
  if (targetUrl) {
    console.log(`\n🚀 Connecting to Cloud PostgreSQL (${targetUrl.split('@')[1] || 'Supabase'})...`);
    const pool = new Pool({
      connectionString: targetUrl,
      ssl: targetUrl.includes('localhost') ? false : { rejectUnauthorized: false }
    });

    try {
      const client = await pool.connect();
      console.log('✅ Connected to Cloud PostgreSQL!');

      for (const table of TABLES) {
        const rows = dataset[table];
        if (!rows || rows.length === 0) continue;

        let migratedCount = 0;
        for (const row of rows) {
          const cols = Object.keys(row);
          const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
          const values = cols.map(c => row[c]);

          const insertSql = `
            INSERT INTO ${table} (${cols.join(', ')})
            VALUES (${placeholders})
            ON CONFLICT (id) DO UPDATE SET ${cols.map(c => `${c} = EXCLUDED.${c}`).join(', ')}
          `;
          await client.query(insertSql, values);
          migratedCount++;
        }

        // Reset PostgreSQL ID sequence
        await client.query(`
          SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 1))
        `);

        console.log(`   ✓ Migrated ${migratedCount} rows into "${table}"`);
      }

      client.release();
      await pool.end();
      console.log('\n🎉 ALL LOCAL DATA SUCCESSFULLY MIGRATED TO CLOUD DATABASE!');
    } catch (err) {
      console.error('\n❌ Cloud migration failed:', err.message);
      console.log('   You can still use the generated SQL script in Supabase SQL editor:');
      console.log(`   ${backupSqlPath}`);
    }
  }

  sqliteDb.close();
}

run().catch(console.error);

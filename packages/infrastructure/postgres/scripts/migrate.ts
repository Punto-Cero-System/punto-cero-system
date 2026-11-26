import { execSync } from 'child_process';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

// Load environment variables from .env.test
const envPath = path.resolve(__dirname, '../.env.test');
const envResult = dotenv.config({ path: envPath });
if (envResult.error) {
  console.error('Failed to load .env.test', envResult.error);
  process.exit(1);
}

// PostgreSQL connection config from env
const config = {
  host: process.env.PG_HOST || 'localhost',
  port: parseInt(process.env.PG_PORT || '5432', 10),
  database: process.env.PG_DATABASE || 'punto_cero_system',
  user: process.env.PG_USER || 'punto_cero_user',
  password: process.env.PG_PASSWORD || 'password123',
};

// Migration base path
const migrationsDir = path.resolve(__dirname, 'migrations');

// Get sorted migration files
const migrationFiles = fs.readdirSync(migrationsDir)
  .filter(f => f.endsWith('.sql') && !f.endsWith('.down.sql'))
  .sort();

console.log(`Found ${migrationFiles.length} migrations to execute`);

// Execute each migration
for (const file of migrationFiles) {
  const filePath = path.join(migrationsDir, file);
  const sql = fs.readFileSync(filePath, 'utf-8');
  const migrationName = file.replace('.sql', '');

  try {
    console.log(`Executing migration: ${migrationName}...`);
    execSync(`PGPASSWORD=${config.password} psql -h ${config.host} -p ${config.port} -U ${config.user} -d ${config.database} -f "${filePath}"`, { stdio: 'inherit' });
    console.log(`  ✓ ${migrationName} executed successfully`);
  } catch (err) {
    console.error(`  ✗ ${migrationName} failed:`, err);
    process.exit(1);
  }
}

console.log('\nAll migrations executed successfully!');

// Verify connection
import { getPool, closePool, validateConnection } from './src/connection';

async function main() {
  const pool = getPool({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user,
    password: config.password,
  });

  const isReady = await validateConnection();
  if (isReady) {
    console.log('� DATABASE_READY');
  } else {
    console.error('❌ Database connection failed');
    process.exit(1);
  }

  await closePool();
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
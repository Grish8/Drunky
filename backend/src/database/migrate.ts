import fs from 'node:fs';
import path from 'node:path';
import { pool } from './client';

async function applySqlFile(client: any, file: string) {
  console.log('Applying SQL migration:', file);
  await client.query(fs.readFileSync(file, 'utf8'));
  await client.query('INSERT INTO _drunky_migrations(name) VALUES($1)', [path.basename(file)]);
}

async function main() {
  const sqlDir = path.resolve(process.cwd(), '../database/migrations');
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS _drunky_migrations (
        name text PRIMARY KEY,
        applied_at timestamptz DEFAULT now()
      )
    `);

    // PostGIS extensions must exist before the generated column SQL runs
    await client.query('CREATE EXTENSION IF NOT EXISTS postgis');
    await client.query('CREATE EXTENSION IF NOT EXISTS pgcrypto');

    const files = fs.readdirSync(sqlDir).filter(f => f.endsWith('.sql')).sort();
    for (const file of files) {
      const applied = await client.query(
        'SELECT 1 FROM _drunky_migrations WHERE name=$1', [file]
      );
      if (applied.rowCount) {
        console.log('↷ Skipping (already applied):', file);
        continue;
      }
      await applySqlFile(client, path.join(sqlDir, file));
    }
  } finally {
    client.release();
  }

  console.log('✅ Migrations complete');
  await pool.end();
}

main().catch((e) => {
  console.error('❌ Migration failed:', e);
  process.exit(1);
});
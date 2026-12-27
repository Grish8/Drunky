import { pool } from './client';

/**
 * Idempotent schema repair.
 * Runs every time the backend starts unless AUTO_REPAIR_SCHEMA=false.
 */
export async function repairSchema(): Promise<void> {
  const client = await pool.connect();
  try {
    console.log('🔧 Checking schema integrity...');

    const requiredTables = [
      'users',
      'user_profiles',
      'user_locations',
      'user_availability',
      'matches',
      'messages',
      'venues',
      'meetups',
      'platform_settings',
      'conversations',
      'user_reports',
    ];
    const tablesCheck = await client.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name = ANY($1::text[])`,
      [requiredTables]
    );
    const existingTables = new Set(tablesCheck.rows.map((row) => row.table_name));
    const missingTables = requiredTables.filter((table) => !existingTables.has(table));
    if (missingTables.length > 0) {
      throw new Error(
        `Schema repair requires existing tables: ${missingTables.join(', ')}. Run database migrations first.`
      );
    }

    // Ensure extensions
    await client.query('CREATE EXTENSION IF NOT EXISTS postgis');
    await client.query('CREATE EXTENSION IF NOT EXISTS pgcrypto');

    // Ensure updated_at columns that Drizzle schema expects
    const updatedAtTables = [
      'users',
      'user_profiles',
      'user_availability',
      'venues',
      'meetups',
      'platform_settings',
    ];
    for (const table of updatedAtTables) {
      await client.query(
        `ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
      );
    }

    // Ensure password_reset_expires_at exists (rename old column if present)
    const colCheck = await client.query<{ column_name: string }>(`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'users'
        AND column_name IN ('password_reset_expires', 'password_reset_expires_at')
    `);
    const cols = colCheck.rows.map((row) => row.column_name);
    if (cols.includes('password_reset_expires') && !cols.includes('password_reset_expires_at')) {
      await client.query(
        'ALTER TABLE users RENAME COLUMN password_reset_expires TO password_reset_expires_at'
      );
      console.log('  ↻ Renamed users.password_reset_expires → password_reset_expires_at');
    } else if (!cols.includes('password_reset_expires_at')) {
      await client.query(
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS password_reset_expires_at TIMESTAMPTZ'
      );
      console.log('  + Added users.password_reset_expires_at');
    }

    // Ensure PostGIS location columns and GIST indexes exist
    await client.query(`
      ALTER TABLE user_locations
        ADD COLUMN IF NOT EXISTS location geography(Point, 4326)
        GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography) STORED
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS user_locations_gix
      ON user_locations USING GIST (location)
    `);

    await client.query(`
      ALTER TABLE venues
        ADD COLUMN IF NOT EXISTS location geography(Point, 4326)
        GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography) STORED
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS venues_location_gix
      ON venues USING GIST (location)
    `);

    // Ensure the configured super admin exists and is usable
    const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@drunky.dev';
    const adminCheck = await client.query<{ id: string; role: string }>(
      'SELECT id, role FROM users WHERE email = $1',
      [adminEmail]
    );
    if (adminCheck.rowCount === 0) {
      const password = process.env.SEED_ADMIN_PASSWORD;
      if (!password) {
        throw new Error(
          'SEED_ADMIN_PASSWORD must be configured before repair can create the super admin.'
        );
      }

      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.hash(password, 12);
      const insertedAdmin = await client.query(
        `INSERT INTO users (
           email, password_hash, full_name, date_of_birth, country_code,
           role, status, email_verified, mfa_enabled
         ) VALUES ($1, $2, $3, $4, $5, 'super_admin', 'active', true, false)
         ON CONFLICT (email) DO UPDATE
         SET role = 'super_admin',
             status = 'active',
             email_verified = true,
             mfa_enabled = COALESCE(users.mfa_enabled, false)
         WHERE users.role IN ('admin', 'super_admin')
         RETURNING id`,
        [adminEmail, hash, 'Super Admin', '1990-01-01', 'KE']
      );
      if (insertedAdmin.rowCount === 0) {
        throw new Error(
          `Refusing to promote non-admin account ${adminEmail} to super admin.`
        );
      } else {
        console.log(`  + Ensured super admin ${adminEmail}`);
      }
    } else {
      if (!['admin', 'super_admin'].includes(adminCheck.rows[0].role)) {
        throw new Error(
          `Refusing to promote non-admin account ${adminEmail} to super admin.`
        );
      }
      await client.query(
        `UPDATE users
         SET role = 'super_admin',
             status = 'active',
             email_verified = true,
             mfa_enabled = COALESCE(mfa_enabled, false)
         WHERE email = $1 AND role IN ('admin', 'super_admin')
           AND (role <> 'super_admin' OR status <> 'active' OR email_verified = false)`,
        [adminEmail]
      );
    }

    // Confirm core tables exist
    const coreTables = [
      'users',
      'user_profiles',
      'user_locations',
      'matches',
      'messages',
      'venues',
      'meetups',
      'conversations',
    ];
    const coreCheck = await client.query<{ count: number }>(`
      SELECT COUNT(*)::int AS count
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name = ANY($1::text[])
    `, [coreTables]);
    const count = Number(coreCheck.rows[0].count);
    if (count < coreTables.length) {
      throw new Error(
        `Only ${count}/${coreTables.length} core tables exist. Run the manual SQL setup script in Neon SQL Editor first.`
      );
    }

    console.log(`✅ Schema repair complete (${count}/${coreTables.length} core tables verified)`);
  } finally {
    client.release();
  }
}

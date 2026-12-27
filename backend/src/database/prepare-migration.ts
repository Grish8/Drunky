import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pool } from "./client";

const migrationTables = [
  "audit_logs",
  "conversations",
  "matches",
  "meetups",
  "messages",
  "notifications",
  "payments",
  "platform_settings",
  "subscriptions",
  "trusted_contacts",
  "user_availability",
  "user_blocks",
  "user_locations",
  "user_photos",
  "user_profiles",
  "user_reports",
  "user_swipes",
  "users",
  "venues",
  "verification_requests",
];

async function prepareMigration() {
  const client = await pool.connect();
  try {
    const historyTable = await client.query<{ exists: boolean }>(
      `SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS exists`
    );
    if (historyTable.rows[0].exists) {
      const history = await client.query(
        'SELECT 1 FROM "drizzle"."__drizzle_migrations" LIMIT 1'
      );
      if (history.rowCount) return;
    }

    const legacySchema = await client.query<{
      tableCount: number;
      hasLegacyStatus: boolean;
      hasLegacyProvider: boolean;
      hasPostgisLedger: boolean;
      hasAccountStatusType: boolean;
      hasProviderType: boolean;
    }>(
      `
        SELECT
          (SELECT count(*)::int
             FROM information_schema.tables
            WHERE table_schema = 'public'
              AND table_type = 'BASE TABLE'
              AND table_name = ANY($1::text[])) AS "tableCount",
          EXISTS (
            SELECT 1
              FROM pg_type t
              JOIN pg_namespace n ON n.oid = t.typnamespace
              JOIN pg_enum e ON e.enumtypid = t.oid
             WHERE n.nspname = 'public'
               AND t.typname = 'account_status'
               AND e.enumlabel = 'pending_verification'
          ) AS "hasLegacyStatus",
          to_regtype('public.payment_provider') IS NOT NULL AS "hasLegacyProvider",
          to_regclass('public._drunky_migrations') IS NOT NULL AS "hasPostgisLedger",
          to_regtype('public.account_status') IS NOT NULL AS "hasAccountStatusType",
          to_regtype('public.provider') IS NOT NULL AS "hasProviderType"
      `,
      [migrationTables]
    );
    const legacy = legacySchema.rows[0];

    if (
      legacy.tableCount === 0 &&
      !legacy.hasAccountStatusType &&
      !legacy.hasPostgisLedger
    ) {
      console.log("No existing application schema found; Drizzle will apply migrations normally.");
      return;
    }

    const customHistory = legacy.hasPostgisLedger
      ? await client.query(
          `SELECT 1 FROM public._drunky_migrations
            WHERE name = '0001_init_postgis.sql'`
        )
      : null;

    if (
      legacy.tableCount !== migrationTables.length ||
      !legacy.hasLegacyStatus ||
      !legacy.hasLegacyProvider ||
      !legacy.hasProviderType ||
      !customHistory?.rowCount
    ) {
      throw new Error(
        "Database has an unrecognized or partial schema without Drizzle migration history. " +
          "No changes were made; inspect and back up the database before reconciling migrations."
      );
    }

    const migrationDir = path.resolve(process.cwd(), "src/database/migrations");
    const initialMigration = fs.readFileSync(
      path.join(migrationDir, "0000_tranquil_supernaut.sql")
    );
    const journal = JSON.parse(
      fs.readFileSync(path.join(migrationDir, "meta/_journal.json"), "utf8")
    ) as { entries: Array<{ tag: string; when: number }> };
    const initialEntry = journal.entries.find(
      (entry) => entry.tag === "0000_tranquil_supernaut"
    );
    if (!initialEntry) {
      throw new Error("Initial Drizzle migration is missing from its journal.");
    }

    const enumUpgradeSql = fs.readFileSync(
      path.resolve(process.cwd(), "src/database/legacy-enum-upgrade.sql"),
      "utf8"
    );
    for (const statement of enumUpgradeSql.split(";").map((part) => part.trim()).filter(Boolean)) {
      await client.query(statement);
    }

    const upgradeSql = fs.readFileSync(
      path.resolve(process.cwd(), "src/database/legacy-schema-upgrade.sql"),
      "utf8"
    );

    await client.query("BEGIN");
    try {
      await client.query(upgradeSql);
      await client.query(`
        CREATE SCHEMA IF NOT EXISTS drizzle
      `);
      await client.query(`
        CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
          id SERIAL PRIMARY KEY,
          hash text NOT NULL,
          created_at bigint
        )
      `);
      await client.query(
        `INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
         VALUES ($1, $2)`,
        [
          createHash("sha256").update(initialMigration).digest("hex"),
          initialEntry.when,
        ]
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }

    console.log("Legacy schema upgraded and initial Drizzle migration recorded.");
  } finally {
    client.release();
    await pool.end();
  }
}

prepareMigration().catch((error) => {
  console.error("❌ Database migration preparation failed:", error);
  process.exitCode = 1;
});

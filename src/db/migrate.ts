import path from "node:path";
import fs from "fs";
import { pool } from "../lib/db";
import { logger } from "../lib/logger";

type MigrationRow = {
  name: string;
};

// get migrations folder path
const MIGRATION_DIR = path.join(process.cwd(), "migrations");

//
const CREATE_MIGRATION_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS migrations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    executed_at TIMESTAMP NOT NULL DEFAULT NOW()
  )
`;

// get migrated migrations from db
async function getExecutedMigrations(): Promise<string[]> {
  const result = await pool.query<MigrationRow>(
    `
      SELECT name FROM migrations ORDER BY name
    `,
  );

  return result.rows.map((row: MigrationRow) => row.name);
}

// get migration files from the migrations table and sort
function getMigrationFiles(): string[] {
  if (!fs.existsSync(MIGRATION_DIR)) {
    fs.mkdirSync(MIGRATION_DIR);
  }

  return fs
    .readdirSync(MIGRATION_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();
}

// run migrations
async function runMigration(fileName: string): Promise<void> {
  const querySql = fs.readFileSync(path.join(MIGRATION_DIR, fileName), "utf-8");

  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query(querySql);
    await client.query("INSERT INTO migrations (name) values ($1)", [fileName]);
    await client.query("COMMIT");

    logger.info(`Migration Completed: ${fileName}`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function migrate(): Promise<void> {
  await pool.query(CREATE_MIGRATION_TABLE_SQL);

  const fetchExecutedMigrations = new Set(await getExecutedMigrations());

  const pendingMigrations = getMigrationFiles().filter(
    (file) => !fetchExecutedMigrations.has(file),
  );

  if (pendingMigrations.length === 0) {
    logger.info("No Pending Migration");
  }

  for (const fileName of pendingMigrations) {
    await runMigration(fileName);
  }

  logger.info("All Migrations Completed...");
}

migrate()
  .catch((error) => {
    logger.error({ err: error }, "Migrations failed");
    process.exit(1);
  })
  .finally(() => pool.end());

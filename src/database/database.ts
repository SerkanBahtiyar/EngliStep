
import * as SQLite from "expo-sqlite";
import { CREATE_TABLES } from "./schema";

const DATABASE_NAME = "englistep.db";

let database: SQLite.SQLiteDatabase | null = null;

async function runMigrations(
  db: SQLite.SQLiteDatabase
): Promise<void> {
  const columns = await db.getAllAsync<{ name: string }>(
    `PRAGMA table_info(vocabulary)`
  );

  const hasLearningStartedAt = columns.some(
    (column) => column.name === "learning_started_at"
  );

  if (!hasLearningStartedAt) {
    await db.execAsync(`
      ALTER TABLE vocabulary
      ADD COLUMN learning_started_at TEXT;
    `);

    // Mevcut öğrenilmemiş kelimeler için yeni süreci
    // migration tarihinden başlat.
    await db.runAsync(
      `UPDATE vocabulary
       SET learning_started_at = ?
       WHERE status != 'mastered'
         AND learning_started_at IS NULL`,
      [new Date().toISOString()]
    );
  }
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (database) {
    return database;
  }

  database = await SQLite.openDatabaseAsync(DATABASE_NAME);

  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
  `);

  await database.execAsync(CREATE_TABLES);

  await runMigrations(database);

  return database;
}

export async function initializeDatabase(): Promise<void> {
  await getDatabase();
}

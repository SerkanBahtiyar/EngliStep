
import { getDatabase } from "../database/database";
import { syncStudyNotifications } from "../lib/notifications";

export type StudySession = {
  id: string;
  session_type: string;
  duration_seconds: number;
  items_completed: number;
  created_at: string;
};

export type StudySessionInput = {
  sessionType: string;
  durationSeconds: number;
  itemsCompleted: number;
};

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function refreshNotificationsSafely(): Promise<void> {
  try {
    await syncStudyNotifications();
  } catch (error) {
    console.error(
      "Çalışma oturumu kaydedildi ancak bildirimler güncellenemedi:",
      error
    );
  }
}

export async function saveStudySession(
  input: StudySessionInput
): Promise<void> {
  if (
    !Number.isFinite(input.durationSeconds) ||
    input.durationSeconds <= 0
  ) {
    return;
  }

  const db = await getDatabase();

  await db.runAsync(
    `
      INSERT INTO study_sessions (
        id,
        session_type,
        duration_seconds,
        items_completed,
        created_at
      )
      VALUES (?, ?, ?, ?, ?)
    `,
    generateId(),
    input.sessionType,
    Math.floor(input.durationSeconds),
    Math.max(0, Math.floor(input.itemsCompleted)),
    new Date().toISOString()
  );

  await refreshNotificationsSafely();
}

export async function getTotalStudyDuration(): Promise<number> {
  const db = await getDatabase();

  const result = await db.getFirstAsync<{
    total: number;
  }>(`
    SELECT COALESCE(SUM(duration_seconds), 0) AS total
    FROM study_sessions
  `);

  return result?.total ?? 0;
}

export async function getMonthlyStudyDuration(): Promise<number> {
  const db = await getDatabase();

  const result = await db.getFirstAsync<{
    total: number;
  }>(`
    SELECT COALESCE(SUM(duration_seconds), 0) AS total
    FROM study_sessions
    WHERE strftime('%Y-%m', created_at, 'localtime') =
          strftime('%Y-%m', 'now', 'localtime')
  `);

  return result?.total ?? 0;
}

export async function getDailyStudyDuration(): Promise<number> {
  const db = await getDatabase();

  const result = await db.getFirstAsync<{
    total: number;
  }>(`
    SELECT COALESCE(SUM(duration_seconds), 0) AS total
    FROM study_sessions
    WHERE date(created_at, 'localtime') = date('now', 'localtime')
  `);

  return result?.total ?? 0;
}

export function formatStudyDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));

  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return `${hours} sa ${minutes} dk`;
  }

  if (minutes > 0) {
    return `${minutes} dk`;
  }

  return `${seconds} sn`;
}

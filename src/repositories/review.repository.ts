
import { getDatabase } from "../database/database";
import type { Vocabulary } from "../types/vocabulary";
import {
  calculateNextReview,
  type ReviewQuality,
} from "../lib/spaced-repetition";
import { syncStudyNotifications } from "../lib/notifications";

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function refreshNotificationsSafely(): Promise<void> {
  try {
    await syncStudyNotifications();
  } catch (error) {
    console.error(
      "Kelime işlemi tamamlandı ancak bildirimler güncellenemedi:",
      error
    );
  }
}

export async function getDueVocabulary(): Promise<Vocabulary[]> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  const rows = await db.getAllAsync<any>(
    `SELECT * FROM vocabulary
     WHERE next_review_at IS NULL
        OR next_review_at <= ?
     ORDER BY
       CASE WHEN next_review_at IS NULL THEN 0 ELSE 1 END,
       next_review_at ASC`,
    [now]
  );

  return rows.map((row) => ({
    ...row,
    synonyms: JSON.parse(row.synonyms || "[]"),
    antonyms: JSON.parse(row.antonyms || "[]"),
  }));
}

export async function getDueVocabularyCount(): Promise<number> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  const result = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count
     FROM vocabulary
     WHERE next_review_at IS NULL
        OR next_review_at <= ?`,
    [now]
  );

  return result?.count ?? 0;
}

export async function submitVocabularyReview(
  vocabularyId: string,
  quality: ReviewQuality
): Promise<void> {
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    const word = await db.getFirstAsync<{
      id: string;
      interval_days: number;
      ease_factor: number;
      repetition_count: number;
      learning_started_at: string | null;
    }>(
      `SELECT
         id,
         interval_days,
         ease_factor,
         repetition_count,
         learning_started_at
       FROM vocabulary
       WHERE id = ?`,
      [vocabularyId]
    );

    if (!word) {
      throw new Error("Kelime bulunamadı.");
    }

    const result = calculateNextReview({
      quality,
      intervalDays: word.interval_days,
      easeFactor: word.ease_factor,
      repetitionCount: word.repetition_count,
      learningStartedAt: word.learning_started_at,
    });

    await db.runAsync(
      `UPDATE vocabulary
       SET interval_days = ?,
           ease_factor = ?,
           repetition_count = ?,
           next_review_at = ?,
           last_review_at = ?,
           learning_started_at = ?,
           status = ?,
           updated_at = ?
       WHERE id = ?`,
      [
        result.intervalDays,
        result.easeFactor,
        result.repetitionCount,
        result.nextReviewAt,
        result.lastReviewAt,
        result.learningStartedAt,
        result.status,
        result.lastReviewAt,
        vocabularyId,
      ]
    );

    await db.runAsync(
      `INSERT INTO review_records (
        id,
        vocabulary_id,
        quality,
        interval_days,
        reviewed_at
      ) VALUES (?, ?, ?, ?, ?)`,
      [
        generateId(),
        vocabularyId,
        quality,
        result.intervalDays,
        result.lastReviewAt,
      ]
    );
  });

  await refreshNotificationsSafely();
}

export async function makeAllVocabularyDueForTesting(): Promise<void> {
  const db = await getDatabase();

  await db.runAsync(
    `UPDATE vocabulary SET next_review_at = NULL`
  );

  await refreshNotificationsSafely();
}

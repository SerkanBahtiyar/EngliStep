
import { getDatabase } from "../database/database";
import type {
  Vocabulary,
  VocabularyInput,
  WordExample,
} from "../types/vocabulary";
import { syncStudyNotifications } from "../lib/notifications";

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function now(): string {
  return new Date().toISOString();
}

function mapVocabulary(row: any): Vocabulary {
  return {
    ...row,
    synonyms: row.synonyms ? JSON.parse(row.synonyms) : [],
    antonyms: row.antonyms ? JSON.parse(row.antonyms) : [],
  };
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

export async function addVocabulary(
  input: VocabularyInput
): Promise<string> {
  const db = await getDatabase();

  const id = generateId();
  const timestamp = now();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO vocabulary (
        id, word, meaning, definition, pronunciation, word_type,
        synonyms, antonyms, notes, level, status, category_id,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.word.trim(),
        input.meaning.trim(),
        input.definition ?? null,
        input.pronunciation ?? null,
        input.word_type ?? null,
        JSON.stringify(input.synonyms ?? []),
        JSON.stringify(input.antonyms ?? []),
        input.notes ?? null,
        input.level ?? "A1",
        "learning",
        input.category_id ?? null,
        timestamp,
        timestamp,
      ]
    );

    for (const example of input.examples ?? []) {
      await db.runAsync(
        `INSERT INTO word_examples (
          id, vocabulary_id, sentence, translation, created_at
        ) VALUES (?, ?, ?, ?, ?)`,
        [
          generateId(),
          id,
          example.sentence.trim(),
          example.translation ?? null,
          timestamp,
        ]
      );
    }
  });

  await refreshNotificationsSafely();

  return id;
}

export async function getAllVocabulary(): Promise<Vocabulary[]> {
  const db = await getDatabase();

  const rows = await db.getAllAsync<any>(
    `SELECT * FROM vocabulary ORDER BY created_at DESC`
  );

  return rows.map(mapVocabulary);
}

export async function getVocabularyById(
  id: string
): Promise<Vocabulary | null> {
  const db = await getDatabase();

  const row = await db.getFirstAsync<any>(
    `SELECT * FROM vocabulary WHERE id = ?`,
    [id]
  );

  return row ? mapVocabulary(row) : null;
}

export async function searchVocabulary(
  query: string
): Promise<Vocabulary[]> {
  const db = await getDatabase();

  const searchTerm = `%${query.trim()}%`;

  const rows = await db.getAllAsync<any>(
    `SELECT * FROM vocabulary
     WHERE word LIKE ? OR meaning LIKE ? OR definition LIKE ?
     ORDER BY word COLLATE NOCASE ASC`,
    [searchTerm, searchTerm, searchTerm]
  );

  return rows.map(mapVocabulary);
}

export async function updateVocabulary(
  id: string,
  input: Partial<VocabularyInput>
): Promise<void> {
  const db = await getDatabase();

  const fields: string[] = [];
  const values: (string | number | null)[] = [];

  const columnMap: Record<string, string> = {
    word: "word",
    meaning: "meaning",
    definition: "definition",
    pronunciation: "pronunciation",
    word_type: "word_type",
    notes: "notes",
    level: "level",
    category_id: "category_id",
  };

  for (const [key, column] of Object.entries(columnMap)) {
    const value = (input as any)[key];

    if (value !== undefined) {
      fields.push(`${column} = ?`);
      values.push(value);
    }
  }

  if (input.synonyms !== undefined) {
    fields.push("synonyms = ?");
    values.push(JSON.stringify(input.synonyms));
  }

  if (input.antonyms !== undefined) {
    fields.push("antonyms = ?");
    values.push(JSON.stringify(input.antonyms));
  }

  if (fields.length === 0) return;

  fields.push("updated_at = ?");
  values.push(now());
  values.push(id);

  await db.runAsync(
    `UPDATE vocabulary SET ${fields.join(", ")} WHERE id = ?`,
    values
  );

  await refreshNotificationsSafely();
}

export async function deleteVocabulary(id: string): Promise<void> {
  const db = await getDatabase();

  await db.runAsync(
    `DELETE FROM vocabulary WHERE id = ?`,
    [id]
  );

  await refreshNotificationsSafely();
}

export async function getWordExamples(
  vocabularyId: string
): Promise<WordExample[]> {
  const db = await getDatabase();

  return db.getAllAsync<WordExample>(
    `SELECT * FROM word_examples
     WHERE vocabulary_id = ?
     ORDER BY created_at ASC`,
    [vocabularyId]
  );
}

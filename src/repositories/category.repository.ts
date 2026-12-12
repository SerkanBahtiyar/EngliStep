
import { getDatabase } from "../database/database";
import type { VocabularyCategory } from "../types/vocabulary";

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export async function addCategory(
  name: string,
  color?: string
): Promise<string> {
  const db = await getDatabase();
  const id = generateId();

  await db.runAsync(
    `INSERT INTO categories (id, name, color, created_at)
     VALUES (?, ?, ?, ?)`,
    [id, name.trim(), color ?? "#C5A46D", new Date().toISOString()]
  );

  return id;
}

export async function getAllCategories(): Promise<VocabularyCategory[]> {
  const db = await getDatabase();

  return db.getAllAsync<VocabularyCategory>(
    `SELECT * FROM categories ORDER BY name COLLATE NOCASE ASC`
  );
}

export async function updateCategory(
  id: string,
  name: string,
  color?: string
): Promise<void> {
  const db = await getDatabase();

  if (color !== undefined) {
    await db.runAsync(
      `UPDATE categories SET name = ?, color = ? WHERE id = ?`,
      [name.trim(), color, id]
    );
  } else {
    await db.runAsync(
      `UPDATE categories SET name = ? WHERE id = ?`,
      [name.trim(), id]
    );
  }
}

export async function deleteCategory(id: string): Promise<void> {
  const db = await getDatabase();

  await db.runAsync(
    `DELETE FROM categories WHERE id = ?`,
    [id]
  );
}

export async function seedDefaultCategories(): Promise<void> {
  const db = await getDatabase();

  const defaults = [
    { name: "Günlük Hayat", color: "#C5A46D" },
    { name: "İş ve Kariyer", color: "#54769B" },
    { name: "Eğitim", color: "#7A8D70" },
    { name: "Seyahat", color: "#B58A72" },
    { name: "Teknoloji", color: "#7776A8" },
    { name: "Duygular", color: "#C47F8C" },
    { name: "Akademik", color: "#648E91" },
    { name: "Diğer", color: "#8993A5" },
  ];

  const existing = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM categories`
  );

  if ((existing?.count ?? 0) > 0) return;

  await db.withTransactionAsync(async () => {
    for (const category of defaults) {
      await db.runAsync(
        `INSERT INTO categories (id, name, color, created_at)
         VALUES (?, ?, ?, ?)`,
        [
          generateId(),
          category.name,
          category.color,
          new Date().toISOString(),
        ]
      );
    }
  });
}

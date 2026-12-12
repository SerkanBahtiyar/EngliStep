
import { getDatabase } from "../database/database";
import type {
  Material,
  MaterialFolder,
  MaterialFileType,
} from "../types/material";

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export type CreateMaterialInput = {
  fileName: string;
  fileType: MaterialFileType;
  fileSize: number;
  localUri: string;
  folderId?: string | null;
  description?: string | null;
};

export async function getAllMaterials(): Promise<Material[]> {
  const db = await getDatabase();

  return db.getAllAsync<Material>(
    `SELECT * FROM materials ORDER BY created_at DESC`
  );
}

export async function getMaterialById(
  id: string
): Promise<Material | null> {
  const db = await getDatabase();

  return db.getFirstAsync<Material>(
    `SELECT * FROM materials WHERE id = ?`,
    [id]
  );
}

export async function createMaterial(
  input: CreateMaterialInput
): Promise<string> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  const id = createId();

  await db.runAsync(
    `INSERT INTO materials (
      id,
      file_name,
      file_type,
      file_size,
      local_uri,
      folder_id,
      description,
      is_favorite,
      created_at,
      updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    [
      id,
      input.fileName,
      input.fileType,
      input.fileSize,
      input.localUri,
      input.folderId ?? null,
      input.description ?? null,
      now,
      now,
    ]
  );

  return id;
}

export async function updateMaterial(
  id: string,
  updates: {
    fileName?: string;
    description?: string | null;
    folderId?: string | null;
  }
): Promise<void> {
  const db = await getDatabase();

  const material = await getMaterialById(id);

  if (!material) {
    throw new Error("Materyal bulunamadı.");
  }

  await db.runAsync(
    `UPDATE materials
     SET file_name = ?,
         description = ?,
         folder_id = ?,
         updated_at = ?
     WHERE id = ?`,
    [
      updates.fileName ?? material.file_name,
      updates.description !== undefined
        ? updates.description
        : material.description,
      updates.folderId !== undefined
        ? updates.folderId
        : material.folder_id,
      new Date().toISOString(),
      id,
    ]
  );
}

export async function deleteMaterial(id: string): Promise<void> {
  const db = await getDatabase();

  await db.runAsync(
    `DELETE FROM materials WHERE id = ?`,
    [id]
  );
}

export async function toggleMaterialFavorite(
  id: string
): Promise<void> {
  const db = await getDatabase();

  await db.runAsync(
    `UPDATE materials
     SET is_favorite = CASE
       WHEN is_favorite = 1 THEN 0
       ELSE 1
     END,
     updated_at = ?
     WHERE id = ?`,
    [new Date().toISOString(), id]
  );
}

export async function getAllMaterialFolders(): Promise<
  MaterialFolder[]
> {
  const db = await getDatabase();

  return db.getAllAsync<MaterialFolder>(
    `SELECT * FROM material_folders ORDER BY name COLLATE NOCASE ASC`
  );
}

export async function createMaterialFolder(
  name: string
): Promise<string> {
  const db = await getDatabase();
  const id = createId();

  await db.runAsync(
    `INSERT INTO material_folders (id, name, created_at)
     VALUES (?, ?, ?)`,
    [id, name.trim(), new Date().toISOString()]
  );

  return id;
}

export async function deleteMaterialFolder(
  id: string
): Promise<void> {
  const db = await getDatabase();

  await db.runAsync(
    `UPDATE materials SET folder_id = NULL WHERE folder_id = ?`,
    [id]
  );

  await db.runAsync(
    `DELETE FROM material_folders WHERE id = ?`,
    [id]
  );
}

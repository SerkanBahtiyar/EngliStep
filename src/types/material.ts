
export type MaterialFileType = "pdf" | "image";

export type Material = {
  id: string;
  file_name: string;
  file_type: MaterialFileType;
  file_size: number;
  local_uri: string;
  folder_id: string | null;
  description: string | null;
  is_favorite: number;
  created_at: string;
  updated_at: string;
};

export type MaterialFolder = {
  id: string;
  name: string;
  created_at: string;
};

export type MaterialTag = {
  id: string;
  material_id: string;
  tag: string;
};

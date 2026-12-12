
export type WordStatus = "learning" | "reviewing" | "mastered";

export type WordLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type Vocabulary = {
  id: string;
  word: string;
  meaning: string;
  definition: string | null;
  pronunciation: string | null;
  word_type: string | null;
  synonyms: string[];
  antonyms: string[];
  notes: string | null;
  level: WordLevel;
  status: WordStatus;
  category_id: string | null;
  interval_days: number;
  ease_factor: number;
  repetition_count: number;
  next_review_at: string | null;
  last_review_at: string | null;
  created_at: string;
  updated_at: string;
};

export type WordExample = {
  id: string;
  vocabulary_id: string;
  sentence: string;
  translation: string | null;
  created_at: string;
};

export type VocabularyInput = {
  word: string;
  meaning: string;
  definition?: string;
  pronunciation?: string;
  word_type?: string;
  synonyms?: string[];
  antonyms?: string[];
  notes?: string;
  level?: WordLevel;
  category_id?: string | null;
  examples?: {
    sentence: string;
    translation?: string;
  }[];
};

export type VocabularyCategory = {
  id: string;
  name: string;
  color: string | null;
  created_at: string;
};

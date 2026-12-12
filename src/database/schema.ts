export const CREATE_TABLES = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  color TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vocabulary (
  id TEXT PRIMARY KEY NOT NULL,
  word TEXT NOT NULL,
  meaning TEXT NOT NULL,
  definition TEXT,
  pronunciation TEXT,
  word_type TEXT,
  synonyms TEXT,
  antonyms TEXT,
  notes TEXT,
  level TEXT DEFAULT 'A1',
  status TEXT DEFAULT 'learning',
  category_id TEXT,
  interval_days INTEGER DEFAULT 0,
  ease_factor REAL DEFAULT 2.5,
  repetition_count INTEGER DEFAULT 0,
  next_review_at TEXT,
  last_review_at TEXT,
  learning_started_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS word_examples (
  id TEXT PRIMARY KEY NOT NULL,
  vocabulary_id TEXT NOT NULL,
  sentence TEXT NOT NULL,
  translation TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (vocabulary_id) REFERENCES vocabulary(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sentences (
  id TEXT PRIMARY KEY NOT NULL,
  sentence TEXT NOT NULL,
  translation TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grammar_topics (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  content TEXT,
  level TEXT DEFAULT 'A1',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grammar_notes (
  id TEXT PRIMARY KEY NOT NULL,
  topic_id TEXT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (topic_id) REFERENCES grammar_topics(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS journal_entries (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS review_records (
  id TEXT PRIMARY KEY NOT NULL,
  vocabulary_id TEXT NOT NULL,
  quality INTEGER NOT NULL,
  reviewed_at TEXT NOT NULL,
  interval_days INTEGER NOT NULL,
  FOREIGN KEY (vocabulary_id) REFERENCES vocabulary(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS study_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  session_type TEXT NOT NULL,
  duration_seconds INTEGER DEFAULT 0,
  items_completed INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS study_goals (
  id TEXT PRIMARY KEY NOT NULL,
  period TEXT NOT NULL UNIQUE,
  daily_review_target INTEGER NOT NULL DEFAULT 20,
  daily_duration_target INTEGER NOT NULL DEFAULT 600,
  weekly_review_target INTEGER NOT NULL DEFAULT 140,
  weekly_duration_target INTEGER NOT NULL DEFAULT 4200,
  monthly_review_target INTEGER NOT NULL DEFAULT 600,
  monthly_duration_target INTEGER NOT NULL DEFAULT 18000,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS materials (
  id TEXT PRIMARY KEY NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER DEFAULT 0,
  local_uri TEXT NOT NULL,
  folder_id TEXT,
  description TEXT,
  is_favorite INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS material_folders (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS material_tags (
  id TEXT PRIMARY KEY NOT NULL,
  material_id TEXT NOT NULL,
  tag TEXT NOT NULL,
  FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quiz_history (
  id TEXT PRIMARY KEY NOT NULL,
  direction TEXT NOT NULL,
  total_questions INTEGER NOT NULL,
  correct_answers INTEGER NOT NULL,
  wrong_answers INTEGER NOT NULL,
  score_percentage REAL NOT NULL,
  duration_seconds INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quiz_answers (
  id TEXT PRIMARY KEY NOT NULL,
  quiz_id TEXT NOT NULL,
  vocabulary_id TEXT,
  word_snapshot TEXT NOT NULL,
  meaning_snapshot TEXT NOT NULL,
  question TEXT NOT NULL,
  selected_answer TEXT,
  correct_answer TEXT NOT NULL,
  direction TEXT NOT NULL,
  is_correct INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (quiz_id) REFERENCES quiz_history(id) ON DELETE CASCADE,
  FOREIGN KEY (vocabulary_id) REFERENCES vocabulary(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_vocabulary_word ON vocabulary(word);
CREATE INDEX IF NOT EXISTS idx_vocabulary_review ON vocabulary(next_review_at);
CREATE INDEX IF NOT EXISTS idx_examples_vocabulary ON word_examples(vocabulary_id);
CREATE INDEX IF NOT EXISTS idx_review_vocabulary ON review_records(vocabulary_id);
CREATE INDEX IF NOT EXISTS idx_materials_folder ON materials(folder_id);
CREATE INDEX IF NOT EXISTS idx_quiz_history_created ON quiz_history(created_at);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_quiz ON quiz_answers(quiz_id);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_vocabulary ON quiz_answers(vocabulary_id);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_correct ON quiz_answers(is_correct);
`;
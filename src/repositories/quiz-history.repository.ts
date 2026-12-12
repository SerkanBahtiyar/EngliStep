
import { getDatabase } from "../database/database";

export type QuizAnswerInput = {
  vocabularyId: string;
  word: string;
  meaning: string;
  question: string;
  selectedAnswer: string | null;
  correctAnswer: string;
  direction: "en-to-tr" | "tr-to-en";
};

export type QuizResultInput = {
  direction: "en-to-tr" | "tr-to-en" | "mixed";
  totalQuestions: number;
  correctAnswers: number;
  durationSeconds: number;
  answers: QuizAnswerInput[];
};

export type QuizHistoryItem = {
  id: string;
  direction: string;
  total_questions: number;
  correct_answers: number;
  wrong_answers: number;
  score_percentage: number;
  duration_seconds: number;
  created_at: string;
};

export type QuizHistoryAnswer = {
  id: string;
  quiz_id: string;
  vocabulary_id: string | null;
  word_snapshot: string;
  meaning_snapshot: string;
  question: string;
  selected_answer: string | null;
  correct_answer: string;
  direction: string;
  is_correct: number;
  created_at: string;
};

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function saveQuizResult(
  input: QuizResultInput
): Promise<string> {
  const db = await getDatabase();
  const id = generateId();
  const timestamp = new Date().toISOString();

  const totalQuestions = input.answers.length;
  const correctAnswers = input.answers.filter(
    (answer) => answer.selectedAnswer === answer.correctAnswer
  ).length;
  const wrongAnswers = totalQuestions - correctAnswers;
  const scorePercentage =
    totalQuestions > 0
      ? Math.round((correctAnswers / totalQuestions) * 100)
      : 0;

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO quiz_history (
        id,
        direction,
        total_questions,
        correct_answers,
        wrong_answers,
        score_percentage,
        duration_seconds,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.direction,
        totalQuestions,
        correctAnswers,
        wrongAnswers,
        scorePercentage,
        Math.max(0, Math.floor(input.durationSeconds)),
        timestamp,
      ]
    );

    for (const answer of input.answers) {
      await db.runAsync(
        `INSERT INTO quiz_answers (
          id,
          quiz_id,
          vocabulary_id,
          word_snapshot,
          meaning_snapshot,
          question,
          selected_answer,
          correct_answer,
          direction,
          is_correct,
          created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          generateId(),
          id,
          answer.vocabularyId,
          answer.word,
          answer.meaning,
          answer.question,
          answer.selectedAnswer,
          answer.correctAnswer,
          answer.direction,
          answer.selectedAnswer === answer.correctAnswer ? 1 : 0,
          timestamp,
        ]
      );
    }
  });

  return id;
}

export async function getQuizHistory(): Promise<QuizHistoryItem[]> {
  const db = await getDatabase();

  return db.getAllAsync<QuizHistoryItem>(
    `SELECT *
     FROM quiz_history
     ORDER BY created_at DESC`
  );
}

export async function getQuizHistoryById(
  quizId: string
): Promise<QuizHistoryItem | null> {
  const db = await getDatabase();

  return db.getFirstAsync<QuizHistoryItem>(
    `SELECT *
     FROM quiz_history
     WHERE id = ?`,
    [quizId]
  );
}

export async function getQuizHistoryAnswers(
  quizId: string
): Promise<QuizHistoryAnswer[]> {
  const db = await getDatabase();

  return db.getAllAsync<QuizHistoryAnswer>(
    `SELECT *
     FROM quiz_answers
     WHERE quiz_id = ?
     ORDER BY created_at ASC`,
    [quizId]
  );
}

export async function getWrongQuizAnswers(): Promise<QuizHistoryAnswer[]> {
  const db = await getDatabase();

  return db.getAllAsync<QuizHistoryAnswer>(
    `SELECT *
     FROM quiz_answers
     WHERE is_correct = 0
     ORDER BY created_at DESC`
  );
}

export async function getUniqueWrongQuizAnswers(): Promise<QuizHistoryAnswer[]> {
  const db = await getDatabase();

  return db.getAllAsync<QuizHistoryAnswer>(
    `SELECT qa.*
     FROM quiz_answers qa
     INNER JOIN (
       SELECT vocabulary_id, MAX(created_at) AS latest_date
       FROM quiz_answers
       WHERE is_correct = 0
         AND vocabulary_id IS NOT NULL
       GROUP BY vocabulary_id
     ) latest
       ON qa.vocabulary_id = latest.vocabulary_id
       AND qa.created_at = latest.latest_date
     WHERE qa.is_correct = 0
     ORDER BY qa.created_at DESC`
  );
}

export type WordQuizPerformance = {
  vocabulary_id: string;
  word: string;
  meaning: string;
  total_questions: number;
  correct_answers: number;
  wrong_answers: number;
  success_percentage: number;
};

export async function getWordQuizPerformance(): Promise<WordQuizPerformance[]> {
  const db = await getDatabase();

  return db.getAllAsync<WordQuizPerformance>(
    `SELECT
       vocabulary_id,
       MAX(word_snapshot) AS word,
       MAX(meaning_snapshot) AS meaning,
       COUNT(*) AS total_questions,
       SUM(is_correct) AS correct_answers,
       COUNT(*) - SUM(is_correct) AS wrong_answers,
       ROUND(
         (SUM(is_correct) * 100.0) / COUNT(*)
       ) AS success_percentage
     FROM quiz_answers
     WHERE vocabulary_id IS NOT NULL
     GROUP BY vocabulary_id
     ORDER BY
       wrong_answers DESC,
       total_questions DESC,
       word COLLATE NOCASE ASC`
  );
}

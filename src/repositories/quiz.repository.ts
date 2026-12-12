import { getUniqueWrongQuizAnswers } from "./quiz-history.repository";
import { getDatabase } from "../database/database";
import type { Vocabulary } from "../types/vocabulary";

export type QuizDirection = "en-to-tr" | "tr-to-en" | "mixed";

export type QuizQuestion = {
  id: string;
  vocabularyId: string;
  question: string;
  options: string[];
  correctAnswer: string;
  direction: "en-to-tr" | "tr-to-en";
};

function shuffle<T>(items: T[]): T[] {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

export async function getQuizVocabulary(): Promise<Vocabulary[]> {
  const db = await getDatabase();

  const rows = await db.getAllAsync<any>(
    `SELECT * FROM vocabulary
     WHERE TRIM(word) != ''
       AND TRIM(meaning) != ''
     ORDER BY word COLLATE NOCASE ASC`
  );

  return rows.map((row) => ({
    ...row,
    synonyms: row.synonyms ? JSON.parse(row.synonyms) : [],
    antonyms: row.antonyms ? JSON.parse(row.antonyms) : [],
  }));
}

export async function generateQuizQuestions(
  questionCount: number,
  direction: QuizDirection = "mixed"
): Promise<QuizQuestion[]> {
  if (!Number.isInteger(questionCount) || questionCount < 1) {
    throw new Error("Soru sayısı en az 1 olmalıdır.");
  }

  const vocabulary = await getQuizVocabulary();

  if (vocabulary.length < 4) {
    throw new Error(
      "Test oluşturmak için en az 4 farklı kelime eklemelisin."
    );
  }

  const selectedWords = shuffle(vocabulary).slice(
    0,
    Math.min(questionCount, vocabulary.length)
  );

  return selectedWords.map((word) => {
    const questionDirection =
      direction === "mixed"
        ? Math.random() < 0.5
          ? "en-to-tr"
          : "tr-to-en"
        : direction;

    const correctAnswer =
      questionDirection === "en-to-tr"
        ? word.meaning
        : word.word;

    const distractors = shuffle(
      vocabulary.filter(
        (item) =>
          item.id !== word.id &&
          (questionDirection === "en-to-tr"
            ? item.meaning.trim().toLocaleLowerCase("tr-TR") !==
              correctAnswer.trim().toLocaleLowerCase("tr-TR")
            : item.word.trim().toLocaleLowerCase("en-US") !==
              correctAnswer.trim().toLocaleLowerCase("en-US"))
      )
    ).slice(0, 3);

    const wrongOptions = distractors.map((item) =>
      questionDirection === "en-to-tr"
        ? item.meaning
        : item.word
    );

    const options = shuffle([correctAnswer, ...wrongOptions]);

    return {
      id: `${word.id}-${Math.random().toString(36).slice(2, 8)}`,
      vocabularyId: word.id,
      question:
        questionDirection === "en-to-tr"
          ? word.word
          : word.meaning,
      options,
      correctAnswer,
      direction: questionDirection,
    };
  });
}

export async function generateWrongQuizQuestions(): Promise<QuizQuestion[]> {
  const [vocabulary, wrongAnswers] = await Promise.all([
    getQuizVocabulary(),
    getUniqueWrongQuizAnswers(),
  ]);

  const wrongWordIds = new Set(
    wrongAnswers
      .map((answer) => answer.vocabulary_id)
      .filter((id): id is string => id !== null)
  );

  const wrongWords = shuffle(
    vocabulary.filter((word) => wrongWordIds.has(word.id))
  );

  if (wrongWords.length === 0) {
    throw new Error("Tekrar test oluşturmak için yanlış cevaplanan kelime bulunamadı.");
  }

  return wrongWords.map((word) => {
    const questionDirection =
      Math.random() < 0.5 ? "en-to-tr" : "tr-to-en";

    const correctAnswer =
      questionDirection === "en-to-tr"
        ? word.meaning
        : word.word;

    const distractors = shuffle(
      vocabulary.filter(
        (item) =>
          item.id !== word.id &&
          (questionDirection === "en-to-tr"
            ? item.meaning.trim().toLocaleLowerCase("tr-TR") !==
              correctAnswer.trim().toLocaleLowerCase("tr-TR")
            : item.word.trim().toLocaleLowerCase("en-US") !==
              correctAnswer.trim().toLocaleLowerCase("en-US"))
      )
    ).slice(0, 3);

    const wrongOptions = distractors.map((item) =>
      questionDirection === "en-to-tr"
        ? item.meaning
        : item.word
    );

    return {
      id: `${word.id}-${Math.random().toString(36).slice(2, 8)}`,
      vocabularyId: word.id,
      question:
        questionDirection === "en-to-tr"
          ? word.word
          : word.meaning,
      options: shuffle([correctAnswer, ...wrongOptions]),
      correctAnswer,
      direction: questionDirection,
    };
  });
}


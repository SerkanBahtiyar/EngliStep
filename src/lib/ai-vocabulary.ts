import { getAllVocabulary, getWordExamples } from "../repositories/vocabulary.repository";

export type AiVocabularyContext = {
  word: string;
  meaning: string;
  level: string;
  status: string;
  word_type: string | null;
  pronunciation: string | null;
  synonyms: string[];
  antonyms: string[];
  examples: {
    sentence: string;
    translation: string | null;
  }[];
};

export async function getAiVocabularyContext(): Promise<AiVocabularyContext[]> {
  const vocabulary = await getAllVocabulary();

  const context = await Promise.all(
    vocabulary.map(async (item) => {
      const examples = await getWordExamples(item.id);

      return {
        word: item.word,
        meaning: item.meaning,
        level: item.level,
        status: item.status,
        word_type: item.word_type,
        pronunciation: item.pronunciation,
        synonyms: item.synonyms,
        antonyms: item.antonyms,
        examples: examples.map((example) => ({
          sentence: example.sentence,
          translation: example.translation,
        })),
      };
    })
  );

  return context;
}
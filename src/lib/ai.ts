
import { supabase } from "./supabase";
import { getAiVocabularyContext } from "./ai-vocabulary";

export type AiMode =
  | "chat"
  | "vocabulary"
  | "grammar"
  | "translation"
  | "writing"
  | "quiz";

export type AiLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type AiMessage = {
  role: "user" | "assistant";
  content: string;
};

type SendAiMessageParams = {
  message: string;
  mode: AiMode;
  level: AiLevel;
  history: AiMessage[];
};

type AiResponse = {
  answer?: string;
  error?: string;
  retryAfterSeconds?: number;
};

export async function sendAiMessage({
  message,
  mode,
  level,
  history,
}: SendAiMessageParams): Promise<string> {
  // Kullanıcının kelime defterini al.
  const vocabulary = await getAiVocabularyContext();

  // İstek boyutunu sınırlamak için en fazla 100 kelime gönder.
  const vocabularyContext = vocabulary.slice(0, 100).map((item) => ({
    word: item.word,
    meaning: item.meaning,
    level: item.level,
    status: item.status,
    word_type: item.word_type,
    pronunciation: item.pronunciation,
    synonyms: item.synonyms.slice(0, 5),
    antonyms: item.antonyms.slice(0, 5),
    examples: item.examples.slice(0, 2),
  }));

  const { data, error } = await supabase.functions.invoke<AiResponse>(
    "ai-assistant",
    {
      body: {
        message,
        mode,
        level,
        history: history.slice(-12),
        vocabulary: vocabularyContext,
      },
    }
  );

  if (error) {
    throw new Error(
      "AI servisine bağlanılamadı. İnternet bağlantını kontrol edip tekrar dene."
    );
  }

  if (!data || typeof data.answer !== "string" || !data.answer.trim()) {
    throw new Error(
      data?.error || "AI yanıt oluşturamadı. Lütfen tekrar dene."
    );
  }

  return data.answer.trim();
}

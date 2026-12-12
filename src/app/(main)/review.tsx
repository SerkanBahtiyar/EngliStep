
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { COLORS } from "../../constants/colors";
import {
  getDueVocabulary,
  submitVocabularyReview,
} from "../../repositories/review.repository";
import { saveStudySession } from "../../repositories/session.repository";
import type { Vocabulary } from "../../types/vocabulary";
import type { ReviewQuality } from "../../lib/spaced-repetition";

const RATINGS: {
  quality: ReviewQuality;
  title: string;
  description: string;
  color: string;
}[] = [
  {
    quality: 0,
    title: "Hiç Hatırlamadım",
    description: "Cevabı hatırlayamadım.",
    color: "#D66C6C",
  },
  {
    quality: 2,
    title: "Zorlandım",
    description: "Cevabı görmekte zorlandım.",
    color: "#D99B43",
  },
  {
    quality: 3,
    title: "Biraz Zor",
    description: "Cevabı güçlükle hatırladım.",
    color: "#C5A46D",
  },
  {
    quality: 4,
    title: "İyi",
    description: "Cevabı doğru hatırladım.",
    color: "#3D9472",
  },
  {
    quality: 5,
    title: "Çok İyi",
    description: "Cevabı kolayca hatırladım.",
    color: "#287A5C",
  },
];

export default function ReviewScreen() {
  const router = useRouter();

  const [words, setWords] = useState<Vocabulary[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [completed, setCompleted] = useState(false);

  const sessionStartedAtRef = useRef<number | null>(null);
  const completedItemsRef = useRef(0);
  const sessionSavedRef = useRef(false);

  const saveCurrentSession = useCallback(async () => {
    const startedAt = sessionStartedAtRef.current;

    if (startedAt === null || sessionSavedRef.current) {
      return;
    }

    sessionSavedRef.current = true;

    try {
      const durationSeconds = Math.floor(
        (Date.now() - startedAt) / 1000
      );

      await saveStudySession({
        sessionType: "vocabulary_review",
        durationSeconds,
        itemsCompleted: completedItemsRef.current,
      });
    } catch (error) {
      sessionSavedRef.current = false;
      console.error("Çalışma oturumu kaydedilemedi:", error);
    }
  }, []);

  const loadWords = useCallback(async () => {
    try {
      setLoading(true);

      sessionStartedAtRef.current = null;
      completedItemsRef.current = 0;
      sessionSavedRef.current = false;

      const dueWords = await getDueVocabulary();

      setWords(dueWords);
      setCurrentIndex(0);
      setShowAnswer(false);
      setCompleted(dueWords.length === 0);

      if (dueWords.length > 0) {
        sessionStartedAtRef.current = Date.now();
      }
    } catch (error) {
      console.error("Tekrar kelimeleri yüklenemedi:", error);
      Alert.alert(
        "Hata",
        "Tekrar kelimeleri yüklenirken bir sorun oluştu."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadWords();

      return () => {
        void saveCurrentSession();
      };
    }, [loadWords, saveCurrentSession])
  );

  const currentWord = words[currentIndex];

  const handleRating = async (quality: ReviewQuality) => {
    if (!currentWord || saving) return;

    try {
      setSaving(true);

      await submitVocabularyReview(currentWord.id, quality);

      completedItemsRef.current += 1;

      if (currentIndex + 1 >= words.length) {
        await saveCurrentSession();
        setCompleted(true);
      } else {
        setCurrentIndex((previous) => previous + 1);
      }

      setShowAnswer(false);
    } catch (error) {
      console.error("Tekrar kaydedilemedi:", error);
      Alert.alert("Hata", "Kelime tekrarı kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.gold} />
        <Text style={styles.loadingText}>Kelimeler hazırlanıyor...</Text>
      </SafeAreaView>
    );
  }

  if (completed || !currentWord) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.completionCard}>
          <Text style={styles.completionIcon}>✦</Text>

          <Text style={styles.completionTitle}>
            {words.length === 0
              ? "Harika bir başlangıç!"
              : "Tekrar tamamlandı!"}
          </Text>

          <Text style={styles.completionDescription}>
            {words.length === 0
              ? "Şu anda tekrar zamanı gelen kelimen bulunmuyor. Yeni kelimeler ekleyerek öğrenmeye devam edebilirsin."
              : `${words.length} kelimelik tekrar oturumunu tamamladın. Düzenli tekrar, kalıcı öğrenmenin anahtarıdır.`}
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={async () => {
              await saveCurrentSession();
              router.back();
            }}
          >
            <Text style={styles.primaryButtonText}>
              Ana Sayfaya Dön
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={async () => {
            await saveCurrentSession();
            router.back();
          }}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Kelime Tekrarı</Text>
          <Text style={styles.headerSubtitle}>
            Aralıklı tekrar sistemi
          </Text>
        </View>

        <Text style={styles.counter}>
          {currentIndex + 1}/{words.length}
        </Text>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${((currentIndex + 1) / words.length) * 100}%`,
            },
          ]}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.instruction}>
          Kelimenin Türkçe anlamını hatırlamaya çalış.
        </Text>

        <View style={styles.wordCard}>
          <Text style={styles.wordLabel}>İNGİLİZCE KELİME</Text>

          <Text style={styles.wordText}>{currentWord.word}</Text>

          {currentWord.pronunciation ? (
            <Text style={styles.pronunciation}>
              /{currentWord.pronunciation}/
            </Text>
          ) : null}

          {currentWord.word_type ? (
            <Text style={styles.wordType}>
              {currentWord.word_type}
            </Text>
          ) : null}

          <View style={styles.cardDivider} />

          {showAnswer ? (
            <View style={styles.answerContainer}>
              <Text style={styles.answerLabel}>
                TÜRKÇE ANLAMI
              </Text>

              <Text style={styles.meaningText}>
                {currentWord.meaning}
              </Text>

              {currentWord.definition ? (
                <Text style={styles.definitionText}>
                  {currentWord.definition}
                </Text>
              ) : null}
            </View>
          ) : (
            <Text style={styles.hiddenAnswer}>
              Cevabı hatırladıktan sonra aşağıdaki butona dokun.
            </Text>
          )}
        </View>

        {!showAnswer ? (
          <Pressable
            style={styles.primaryButton}
            onPress={() => setShowAnswer(true)}
          >
            <Text style={styles.primaryButtonText}>
              Cevabı Göster
            </Text>
          </Pressable>
        ) : (
          <View style={styles.ratingSection}>
            <Text style={styles.ratingTitle}>
              Bu kelimeyi ne kadar hatırladın?
            </Text>

            {RATINGS.map((rating) => (
              <Pressable
                key={rating.quality}
                disabled={saving}
                style={[
                  styles.ratingButton,
                  { borderColor: rating.color },
                  saving && styles.disabledButton,
                ]}
                onPress={() => handleRating(rating.quality)}
              >
                <View style={styles.ratingTextContainer}>
                  <Text
                    style={[
                      styles.ratingName,
                      { color: rating.color },
                    ]}
                  >
                    {rating.title}
                  </Text>

                  <Text style={styles.ratingDescription}>
                    {rating.description}
                  </Text>
                </View>

                {saving ? (
                  <ActivityIndicator color={rating.color} />
                ) : (
                  <Text
                    style={[
                      styles.ratingArrow,
                      { color: rating.color },
                    ]}
                  >
                    ›
                  </Text>
                )}
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 14,
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  backText: {
    fontSize: 30,
    color: COLORS.navy,
    marginTop: -4,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.navy,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  counter: {
    color: COLORS.gold,
    fontWeight: "800",
    fontSize: 14,
  },
  progressTrack: {
    height: 5,
    backgroundColor: COLORS.border,
    marginHorizontal: 20,
    borderRadius: 10,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.gold,
    borderRadius: 10,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  instruction: {
    color: COLORS.textSecondary,
    fontSize: 14,
    textAlign: "center",
    marginTop: 18,
    marginBottom: 20,
  },
  wordCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 26,
    minHeight: 300,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  wordLabel: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
  },
  wordText: {
    color: COLORS.navy,
    fontSize: 34,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 20,
  },
  pronunciation: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: 10,
  },
  wordType: {
    color: COLORS.gold,
    fontSize: 12,
    marginTop: 8,
    fontWeight: "700",
  },
  cardDivider: {
    width: "100%",
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 26,
  },
  hiddenAnswer: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 21,
  },
  answerContainer: {
    width: "100%",
    alignItems: "center",
  },
  answerLabel: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
  },
  meaningText: {
    color: COLORS.navy,
    fontSize: 23,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 14,
  },
  definitionText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    marginTop: 12,
  },
  primaryButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: "center",
    marginTop: 22,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  ratingSection: {
    marginTop: 26,
  },
  ratingTitle: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 14,
  },
  ratingButton: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderRadius: 14,
    padding: 15,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ratingTextContainer: {
    flex: 1,
  },
  ratingName: {
    fontSize: 14,
    fontWeight: "800",
  },
  ratingDescription: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  ratingArrow: {
    fontSize: 25,
    fontWeight: "600",
    marginLeft: 10,
  },
  disabledButton: {
    opacity: 0.6,
  },
  completionCard: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
  },
  completionIcon: {
    color: COLORS.gold,
    fontSize: 58,
    marginBottom: 20,
  },
  completionTitle: {
    color: COLORS.navy,
    fontSize: 25,
    fontWeight: "800",
    textAlign: "center",
  },
  completionDescription: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 23,
    textAlign: "center",
    marginTop: 14,
  },
});

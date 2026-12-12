
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";

import { COLORS } from "../../constants/colors";
import {
  getUniqueWrongQuizAnswers,
  type QuizHistoryAnswer,
} from "../../repositories/quiz-history.repository";

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function QuizWrongAnswersScreen() {
  const router = useRouter();

  const [wrongAnswers, setWrongAnswers] = useState<
    QuizHistoryAnswer[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWrongAnswers = useCallback(async () => {
    try {
      setError(null);
      setIsLoading(true);

      const result = await getUniqueWrongQuizAnswers();
      setWrongAnswers(result);
    } catch (err) {
      console.error("Yanlış cevaplar yüklenemedi:", err);
      setError("Yanlış cevaplar yüklenirken bir sorun oluştu.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadWrongAnswers();
    }, [loadWrongAnswers])
  );

  function startWrongAnswersQuiz() {
    router.push({
      pathname: "/(main)/quiz",
      params: { mode: "wrong" },
    });
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom"]}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Yanlış Cevaplarım</Text>
            <Text style={styles.headerSubtitle}>
              Tekrar çalışman gereken kelimeler
            </Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryEyebrow}>
            TEKRAR ÇALIŞMA LİSTESİ
          </Text>
          <Text style={styles.summaryNumber}>
            {wrongAnswers.length}
          </Text>
          <Text style={styles.summaryDescription}>
            Farklı kelimede yanlış cevap verdin.
          </Text>
        </View>

        {isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={COLORS.gold} />
            <Text style={styles.stateText}>
              Yanlış cevaplar yükleniyor...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>{error}</Text>
            <Pressable
              style={styles.retryButton}
              onPress={loadWrongAnswers}
            >
              <Text style={styles.retryButtonText}>Tekrar Dene</Text>
            </Pressable>
          </View>
        ) : wrongAnswers.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>✓</Text>
            <Text style={styles.emptyTitle}>
              Henüz yanlış cevabın yok.
            </Text>
            <Text style={styles.emptyText}>
              Testlerde yanlış cevapladığın kelimeler burada
              listelenecek.
            </Text>
          </View>
        ) : (
          <>
            <Pressable
              style={styles.startButton}
              onPress={startWrongAnswersQuiz}
            >
              <Text style={styles.startButtonText}>
                Bu Kelimelerle Tekrar Test Yap
              </Text>
            </Pressable>

            <Text style={styles.sectionTitle}>
              Tekrar çalışılacak kelimeler
            </Text>

            {wrongAnswers.map((answer) => (
              <View key={answer.id} style={styles.wordCard}>
                <View style={styles.wordHeader}>
                  <View style={styles.wordContent}>
                    <Text style={styles.wordText}>
                      {answer.word_snapshot}
                    </Text>
                    <Text style={styles.meaningText}>
                      {answer.meaning_snapshot}
                    </Text>
                  </View>

                  <View style={styles.wrongBadge}>
                    <Text style={styles.wrongBadgeText}>
                      Yanlış
                    </Text>
                  </View>
                </View>

                <View style={styles.answerDivider} />

                <Text style={styles.questionLabel}>
                  Testteki soru
                </Text>
                <Text style={styles.questionText}>
                  {answer.question}
                </Text>

                <Text style={styles.answerLabel}>
                  Senin cevabın
                </Text>
                <Text style={styles.wrongAnswerText}>
                  {answer.selected_answer ?? "Cevap verilmedi"}
                </Text>

                <Text style={styles.answerLabel}>
                  Doğru cevap
                </Text>
                <Text style={styles.correctAnswerText}>
                  {answer.correct_answer}
                </Text>

                <Text style={styles.dateText}>
                  {formatDate(answer.created_at)}
                </Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backText: {
    fontSize: 30,
    color: COLORS.navy,
    marginTop: -4,
  },
  headerText: {
    marginLeft: 14,
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.navy,
  },
  headerSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  summaryCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 23,
    padding: 24,
    marginBottom: 22,
  },
  summaryEyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: COLORS.gold,
  },
  summaryNumber: {
    fontSize: 48,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 10,
  },
  summaryDescription: {
    fontSize: 12,
    color: "#D8DFE9",
    marginTop: 3,
  },
  centerState: {
    paddingVertical: 45,
    alignItems: "center",
    gap: 12,
  },
  stateText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 25,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIcon: {
    fontSize: 35,
    color: COLORS.success,
    fontWeight: "900",
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.navy,
    textAlign: "center",
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 19,
  },
  retryButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 16,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  startButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: "center",
    marginBottom: 24,
  },
  startButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.navy,
    marginBottom: 13,
  },
  wordCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 12,
  },
  wordHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  wordContent: {
    flex: 1,
  },
  wordText: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.navy,
  },
  meaningText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  wrongBadge: {
    backgroundColor: "#FCECEC",
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginLeft: 10,
  },
  wrongBadgeText: {
    color: COLORS.danger,
    fontSize: 10,
    fontWeight: "800",
  },
  answerDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 15,
  },
  questionLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.textSecondary,
    marginBottom: 5,
  },
  questionText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.navy,
    marginBottom: 13,
  },
  answerLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.textSecondary,
    marginBottom: 4,
    marginTop: 7,
  },
  wrongAnswerText: {
    fontSize: 13,
    color: COLORS.danger,
    fontWeight: "600",
  },
  correctAnswerText: {
    fontSize: 13,
    color: COLORS.success,
    fontWeight: "800",
  },
  dateText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 14,
    textAlign: "right",
  },
});

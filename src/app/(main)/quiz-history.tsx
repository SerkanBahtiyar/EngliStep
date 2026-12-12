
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
  getQuizHistory,
  getQuizHistoryAnswers,
  type QuizHistoryItem,
  type QuizHistoryAnswer,
} from "../../repositories/quiz-history.repository";

function formatDate(value: string): string {
  return new Date(value).toLocaleString("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(seconds: number): string {
  const safeSeconds = Math.max(0, seconds);
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;

  if (minutes > 0) {
    return `${minutes} dk ${remainingSeconds} sn`;
  }

  return `${remainingSeconds} sn`;
}

function getDirectionLabel(direction: string): string {
  if (direction === "en-to-tr") return "İngilizce → Türkçe";
  if (direction === "tr-to-en") return "Türkçe → İngilizce";
  return "Karışık";
}

export default function QuizHistoryScreen() {
  const router = useRouter();

  const [history, setHistory] = useState<QuizHistoryItem[]>([]);
  const [selectedQuizId, setSelectedQuizId] = useState<string | null>(
    null
  );
  const [selectedAnswers, setSelectedAnswers] = useState<
    QuizHistoryAnswer[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const result = await getQuizHistory();
      setHistory(result);
    } catch (err) {
      console.error("Test geçmişi yüklenemedi:", err);
      setError("Test geçmişi yüklenirken bir sorun oluştu.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  async function toggleQuizDetails(quizId: string) {
    if (selectedQuizId === quizId) {
      setSelectedQuizId(null);
      setSelectedAnswers([]);
      return;
    }

    try {
      setSelectedQuizId(quizId);
      setIsDetailLoading(true);

      const answers = await getQuizHistoryAnswers(quizId);
      setSelectedAnswers(answers);
    } catch (err) {
      console.error("Test cevapları yüklenemedi:", err);
      setSelectedAnswers([]);
    } finally {
      setIsDetailLoading(false);
    }
  }

  const totalTests = history.length;

  const averageScore =
    totalTests > 0
      ? Math.round(
          history.reduce(
            (total, item) => total + item.score_percentage,
            0
          ) / totalTests
        )
      : 0;

  const totalQuestions = history.reduce(
    (total, item) => total + item.total_questions,
    0
  );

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
            <Text style={styles.headerTitle}>Test Geçmişi</Text>
            <Text style={styles.headerSubtitle}>
              Önceki testlerini ve sonuçlarını incele
            </Text>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.gold} />
            <Text style={styles.loadingText}>
              Test geçmişin yükleniyor...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Bir sorun oluştu</Text>
            <Text style={styles.emptyDescription}>{error}</Text>
            <Pressable
              style={styles.retryButton}
              onPress={loadHistory}
            >
              <Text style={styles.retryButtonText}>
                Tekrar Dene
              </Text>
            </Pressable>
          </View>
        ) : history.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>✦</Text>
            <Text style={styles.emptyTitle}>
              Henüz test geçmişin yok.
            </Text>
            <Text style={styles.emptyDescription}>
              İlk kelime testini tamamladığında sonuçların burada
              görüntülenecek.
            </Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => router.back()}
            >
              <Text style={styles.retryButtonText}>
                Testlere Dön
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryEyebrow}>
                ÖĞRENME ÖZETİN
              </Text>

              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryNumber}>
                    {totalTests}
                  </Text>
                  <Text style={styles.summaryLabel}>
                    Toplam test
                  </Text>
                </View>

                <View style={styles.summaryDivider} />

                <View style={styles.summaryItem}>
                  <Text style={styles.summaryNumber}>
                    %{averageScore}
                  </Text>
                  <Text style={styles.summaryLabel}>
                    Ortalama başarı
                  </Text>
                </View>

                <View style={styles.summaryDivider} />

                <View style={styles.summaryItem}>
                  <Text style={styles.summaryNumber}>
                    {totalQuestions}
                  </Text>
                  <Text style={styles.summaryLabel}>
                    Toplam soru
                  </Text>
                </View>
              </View>
            </View>

            <Pressable
              style={styles.performanceButton}
              onPress={() =>
                router.push("/(main)/quiz-word-performance")
              }
            >
              <Text style={styles.performanceButtonText}>
                Kelime Başarı Analizini Gör →
              </Text>
            </Pressable>

            <Text style={styles.sectionTitle}>
              Tamamlanan testler
            </Text>

            {history.map((item) => {
              const isExpanded = selectedQuizId === item.id;

              return (
                <View key={item.id} style={styles.historyCard}>
                  <Pressable
                    style={styles.historyHeader}
                    onPress={() => toggleQuizDetails(item.id)}
                  >
                    <View style={styles.historyMain}>
                      <Text style={styles.historyDate}>
                        {formatDate(item.created_at)}
                      </Text>
                      <Text style={styles.historyDirection}>
                        {getDirectionLabel(item.direction)}
                      </Text>
                      <Text style={styles.historyMeta}>
                        {item.total_questions} soru ·{" "}
                        {formatDuration(item.duration_seconds)}
                      </Text>
                    </View>

                    <View style={styles.scoreContainer}>
                      <Text
                        style={[
                          styles.scorePercentage,
                          {
                            color:
                              item.score_percentage >= 80
                                ? COLORS.success
                                : item.score_percentage >= 50
                                  ? COLORS.warning
                                  : COLORS.danger,
                          },
                        ]}
                      >
                        %{item.score_percentage}
                      </Text>
                      <Text style={styles.expandText}>
                        {isExpanded ? "Kapat" : "Detay"}
                      </Text>
                    </View>
                  </Pressable>

                  <View style={styles.resultRow}>
                    <Text style={styles.correctLabel}>
                      ✓ {item.correct_answers} doğru
                    </Text>
                    <Text style={styles.wrongLabel}>
                      ✕ {item.wrong_answers} yanlış
                    </Text>
                  </View>

                  {isExpanded && (
                    <View style={styles.detailsContainer}>
                      <View style={styles.detailsDivider} />

                      {isDetailLoading ? (
                        <ActivityIndicator
                          color={COLORS.gold}
                          style={styles.detailLoader}
                        />
                      ) : selectedAnswers.length === 0 ? (
                        <Text style={styles.detailEmpty}>
                          Bu test için cevap kaydı bulunamadı.
                        </Text>
                      ) : (
                        selectedAnswers.map((answer, index) => (
                          <View
                            key={answer.id}
                            style={styles.answerCard}
                          >
                            <View style={styles.answerHeading}>
                              <Text style={styles.answerNumber}>
                                Soru {index + 1}
                              </Text>
                              <Text
                                style={[
                                  styles.answerStatus,
                                  {
                                    color: answer.is_correct
                                      ? COLORS.success
                                      : COLORS.danger,
                                  },
                                ]}
                              >
                                {answer.is_correct
                                  ? "Doğru"
                                  : "Yanlış"}
                              </Text>
                            </View>

                            <Text style={styles.answerQuestion}>
                              {answer.question}
                            </Text>

                            {!answer.is_correct && (
                              <Text style={styles.selectedAnswer}>
                                Senin cevabın:{" "}
                                {answer.selected_answer ?? "Boş"}
                              </Text>
                            )}

                            <Text style={styles.correctAnswer}>
                              Doğru cevap: {answer.correct_answer}
                            </Text>
                          </View>
                        ))
                      )}
                    </View>
                  )}
                </View>
              );
            })}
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
    paddingBottom: 45,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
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
    flex: 1,
    marginLeft: 14,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.navy,
  },
  headerSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  loadingContainer: {
    paddingVertical: 65,
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  summaryCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 22,
    padding: 21,
    marginBottom: 18,
  },
  summaryEyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.3,
    color: COLORS.gold,
    marginBottom: 22,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
  },
  summaryNumber: {
    fontSize: 23,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  summaryLabel: {
    fontSize: 10,
    color: "#D8DFE9",
    marginTop: 6,
    textAlign: "center",
  },
  summaryDivider: {
    width: 1,
    height: 38,
    backgroundColor: "#40506A",
  },
  performanceButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 15,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 25,
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  performanceButtonText: {
    color: COLORS.gold,
    fontSize: 13,
    fontWeight: "800",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.navy,
    marginBottom: 14,
  },
  historyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
  },
  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  historyMain: {
    flex: 1,
    paddingRight: 10,
  },
  historyDate: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.navy,
  },
  historyDirection: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  historyMeta: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  scoreContainer: {
    alignItems: "center",
    minWidth: 65,
  },
  scorePercentage: {
    fontSize: 21,
    fontWeight: "900",
  },
  expandText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  resultRow: {
    flexDirection: "row",
    gap: 18,
    marginTop: 15,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  correctLabel: {
    color: COLORS.success,
    fontSize: 11,
    fontWeight: "700",
  },
  wrongLabel: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: "700",
  },
  detailsContainer: {
    marginTop: 14,
  },
  detailsDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 14,
  },
  detailLoader: {
    padding: 15,
  },
  detailEmpty: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: "center",
    padding: 12,
  },
  answerCard: {
    backgroundColor: COLORS.background,
    borderRadius: 13,
    padding: 13,
    marginBottom: 9,
  },
  answerHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 9,
  },
  answerNumber: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.textSecondary,
  },
  answerStatus: {
    fontSize: 10,
    fontWeight: "800",
  },
  answerQuestion: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.navy,
    marginBottom: 8,
  },
  selectedAnswer: {
    fontSize: 11,
    color: COLORS.danger,
    marginBottom: 5,
  },
  correctAnswer: {
    fontSize: 11,
    color: COLORS.success,
    fontWeight: "700",
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    marginTop: 20,
  },
  emptyIcon: {
    fontSize: 32,
    color: COLORS.gold,
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.navy,
    textAlign: "center",
  },
  emptyDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginTop: 10,
  },
  retryButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 13,
    paddingHorizontal: 22,
    paddingVertical: 13,
    marginTop: 20,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
});

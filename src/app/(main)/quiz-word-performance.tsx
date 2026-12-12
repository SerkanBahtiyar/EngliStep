
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";

import { COLORS } from "../../constants/colors";
import {
  getWordQuizPerformance,
  type WordQuizPerformance,
} from "../../repositories/quiz-history.repository";

export default function QuizWordPerformanceScreen() {
  const router = useRouter();

  const [words, setWords] = useState<WordQuizPerformance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "weak" | "strong">("all");

  const loadPerformance = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await getWordQuizPerformance();
      setWords(result);
    } catch (error) {
      console.error("Kelime başarı analizi yüklenemedi:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPerformance();
    }, [loadPerformance])
  );

  const totalQuestions = words.reduce(
    (sum, word) => sum + word.total_questions,
    0
  );

  const totalCorrect = words.reduce(
    (sum, word) => sum + word.correct_answers,
    0
  );

  const overallSuccess =
    totalQuestions > 0
      ? Math.round((totalCorrect / totalQuestions) * 100)
      : 0;

  const filteredWords = [...words]
    .filter((word) => {
      if (filter === "weak") return word.success_percentage < 50;
      if (filter === "strong") return word.success_percentage >= 80;
      return true;
    })
    .sort((a, b) => {
      if (filter === "strong") {
        return b.success_percentage - a.success_percentage;
      }

      if (filter === "weak") {
        return a.success_percentage - b.success_percentage;
      }

      return b.wrong_answers - a.wrong_answers;
    });

  function getPerformanceColor(percentage: number) {
    if (percentage >= 80) return COLORS.success;
    if (percentage >= 50) return COLORS.warning;
    return COLORS.danger;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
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
            <Text style={styles.headerTitle}>
              Kelime Başarı Analizi
            </Text>
            <Text style={styles.headerSubtitle}>
              Kelime bazında gelişimini takip et
            </Text>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={COLORS.gold} />
            <Text style={styles.loadingText}>
              Başarı verileri yükleniyor...
            </Text>
          </View>
        ) : words.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>📊</Text>
            <Text style={styles.emptyTitle}>
              Henüz analiz verisi yok
            </Text>
            <Text style={styles.emptyDescription}>
              Kelime testleri çözdükçe kelime bazlı başarı
              istatistiklerin burada görünecek.
            </Text>
            <Pressable
              style={styles.actionButton}
              onPress={() => router.push("/(main)/quiz")}
            >
              <Text style={styles.actionButtonText}>
                Test Çöz
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryEyebrow}>
                GENEL KELİME BAŞARISI
              </Text>
              <Text style={styles.summaryPercentage}>
                %{overallSuccess}
              </Text>
              <Text style={styles.summaryDescription}>
                {words.length} farklı kelimede {totalQuestions} soru
                cevapladın.
              </Text>

              <View style={styles.summaryStats}>
                <View style={styles.summaryStat}>
                  <Text style={styles.summaryStatNumber}>
                    {totalCorrect}
                  </Text>
                  <Text style={styles.summaryStatLabel}>
                    Doğru
                  </Text>
                </View>

                <View style={styles.summaryDivider} />

                <View style={styles.summaryStat}>
                  <Text style={styles.summaryStatNumber}>
                    {totalQuestions - totalCorrect}
                  </Text>
                  <Text style={styles.summaryStatLabel}>
                    Yanlış
                  </Text>
                </View>

                <View style={styles.summaryDivider} />

                <View style={styles.summaryStat}>
                  <Text style={styles.summaryStatNumber}>
                    {words.length}
                  </Text>
                  <Text style={styles.summaryStatLabel}>
                    Kelime
                  </Text>
                </View>
              </View>
            </View>

            <Text style={styles.sectionTitle}>
              Kelime performansları
            </Text>

            <View style={styles.filterRow}>
              {[
                { value: "all", label: "Tümü" },
                { value: "weak", label: "Geliştirilmeli" },
                { value: "strong", label: "Başarılı" },
              ].map((item) => (
                <Pressable
                  key={item.value}
                  style={[
                    styles.filterButton,
                    filter === item.value &&
                      styles.filterButtonActive,
                  ]}
                  onPress={() =>
                    setFilter(item.value as typeof filter)
                  }
                >
                  <Text
                    style={[
                      styles.filterText,
                      filter === item.value &&
                        styles.filterTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {filteredWords.length === 0 ? (
              <View style={styles.emptyFilterCard}>
                <Text style={styles.emptyFilterText}>
                  Bu kategoride henüz kelime bulunmuyor.
                </Text>
              </View>
            ) : (
              filteredWords.map((word) => {
                const performanceColor = getPerformanceColor(
                  word.success_percentage
                );

                return (
                  <View
                    key={word.vocabulary_id}
                    style={styles.wordCard}
                  >
                    <View style={styles.wordHeader}>
                      <View style={styles.wordInfo}>
                        <Text style={styles.wordText}>
                          {word.word}
                        </Text>
                        <Text style={styles.meaningText}>
                          {word.meaning}
                        </Text>
                      </View>

                      <Text
                        style={[
                          styles.wordPercentage,
                          { color: performanceColor },
                        ]}
                      >
                        %{word.success_percentage}
                      </Text>
                    </View>

                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${word.success_percentage}%`,
                            backgroundColor: performanceColor,
                          },
                        ]}
                      />
                    </View>

                    <View style={styles.wordStats}>
                      <Text style={styles.wordStatText}>
                        {word.total_questions} soru
                      </Text>
                      <Text style={styles.correctStat}>
                        {word.correct_answers} doğru
                      </Text>
                      <Text style={styles.wrongStat}>
                        {word.wrong_answers} yanlış
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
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
    padding: 22,
    paddingBottom: 40,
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
    marginLeft: 14,
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.navy,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  loadingCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 30,
    alignItems: "center",
    gap: 13,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIcon: {
    fontSize: 38,
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.navy,
    marginBottom: 9,
  },
  emptyDescription: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 21,
    textAlign: "center",
  },
  actionButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 13,
    paddingHorizontal: 28,
    paddingVertical: 14,
    marginTop: 20,
  },
  actionButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  summaryCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 23,
    padding: 23,
    marginBottom: 25,
  },
  summaryEyebrow: {
    fontSize: 10,
    letterSpacing: 1.3,
    fontWeight: "800",
    color: COLORS.gold,
  },
  summaryPercentage: {
    fontSize: 52,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 12,
  },
  summaryDescription: {
    fontSize: 12,
    color: "#D8DFE9",
    marginTop: 5,
  },
  summaryStats: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    borderTopWidth: 1,
    borderTopColor: "#40506A",
    marginTop: 23,
    paddingTop: 19,
  },
  summaryStat: {
    flex: 1,
    alignItems: "center",
  },
  summaryStatNumber: {
    fontSize: 21,
    fontWeight: "800",
    color: COLORS.gold,
  },
  summaryStatLabel: {
    fontSize: 11,
    color: "#D8DFE9",
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
    height: 32,
    backgroundColor: "#40506A",
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.navy,
    marginBottom: 14,
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterButtonActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.gold,
  },
  filterText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: "#FFFFFF",
  },
  wordCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 17,
    padding: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 11,
  },
  wordHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  wordInfo: {
    flex: 1,
    marginRight: 10,
  },
  wordText: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.navy,
  },
  meaningText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  wordPercentage: {
    fontSize: 20,
    fontWeight: "900",
  },
  progressTrack: {
    height: 7,
    borderRadius: 5,
    backgroundColor: COLORS.surfaceSecondary,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 5,
  },
  wordStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    flexWrap: "wrap",
    gap: 7,
  },
  wordStatText: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  correctStat: {
    fontSize: 10,
    color: COLORS.success,
    fontWeight: "700",
  },
  wrongStat: {
    fontSize: 10,
    color: COLORS.danger,
    fontWeight: "700",
  },
  emptyFilterCard: {
    backgroundColor: COLORS.surface,
    padding: 20,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyFilterText: {
    textAlign: "center",
    color: COLORS.textSecondary,
    fontSize: 12,
  },
});

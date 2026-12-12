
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
  getLearningStatistics,
  getDailyReviewHistory,
  getWeeklyReviewHistory,
  getMonthlyStudySummary,
  getReviewPerformance,
  getStudyCalendarHistory,
  type LearningStatistics,
  type DailyReviewData,
  type WeeklyReviewData,
  type MonthlyStudySummary,
  type ReviewPerformance,
  type StudyCalendarDay,
} from "../../repositories/statistics.repository";
import {
  getDailyStudyDuration,
  getMonthlyStudyDuration,
  getTotalStudyDuration,
  formatStudyDuration,
} from "../../repositories/session.repository";
import {
  getStudyGoalProgress,
  type StudyGoalProgress,
  type GoalProgress,
} from "../../repositories/goals.repository";

const EMPTY_STATS: LearningStatistics = {
  totalWords: 0,
  learningWords: 0,
  reviewingWords: 0,
  masteredWords: 0,
  totalReviews: 0,
  todayReviews: 0,
};

const EMPTY_MONTHLY: MonthlyStudySummary = {
  totalReviews: 0,
  studiedDays: 0,
  successfulReviews: 0,
  successRate: 0,
  averageReviewsPerDay: 0,
};

const EMPTY_PERFORMANCE: ReviewPerformance = {
  successfulReviews: 0,
  unsuccessfulReviews: 0,
  successRate: 0,
};

const WEEKDAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

function BarChart({
  data,
  valueKey,
}: {
  data: (DailyReviewData | WeeklyReviewData)[];
  valueKey: "daily" | "weekly";
}) {
  const maxValue = Math.max(...data.map((item) => item.reviews), 1);

  return (
    <View style={styles.chartContainer}>
      {data.map((item, index) => {
        const height =
          item.reviews > 0
            ? Math.max((item.reviews / maxValue) * 125, 5)
            : 3;

        return (
          <View key={`${item.label}-${index}`} style={styles.chartColumn}>
            <Text style={styles.chartValue}>{item.reviews}</Text>

            <View style={styles.chartBarArea}>
              <View
                style={[
                  styles.chartBar,
                  {
                    height,
                    backgroundColor:
                      item.reviews > 0 ? COLORS.gold : COLORS.border,
                  },
                ]}
              />
            </View>

            <Text style={styles.chartLabel}>
              {valueKey === "daily"
                ? (item as DailyReviewData).label
                : (item as WeeklyReviewData).label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function getCalendarOffset(date: string): number {
  const day = new Date(`${date}T12:00:00`).getDay();
  return (day + 6) % 7;
}

function GoalProgressRow({
  label,
  progress,
  isDuration = false,
}: {
  label: string;
  progress: GoalProgress;
  isDuration?: boolean;
}) {
  const completed = isDuration
    ? formatStudyDuration(progress.completed)
    : progress.completed.toString();

  const target = isDuration
    ? formatStudyDuration(progress.target)
    : progress.target.toString();

  const remaining = isDuration
    ? formatStudyDuration(progress.remaining)
    : progress.remaining.toString();

  return (
    <View style={styles.goalProgressItem}>
      <View style={styles.goalProgressHeader}>
        <Text style={styles.goalProgressLabel}>{label}</Text>
        <Text style={styles.goalProgressPercentage}>
          %{progress.percentage}
        </Text>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${progress.percentage}%` },
          ]}
        />
      </View>

      <View style={styles.goalProgressFooter}>
        <Text style={styles.goalProgressValue}>
          {completed} / {target}
        </Text>

        <Text style={styles.goalProgressRemaining}>
          {progress.remaining === 0
            ? "Hedef tamamlandı!"
            : `Kalan: ${remaining}`}
        </Text>
      </View>
    </View>
  );
}

function GoalProgressCard({
  title,
  icon,
  reviews,
  duration,
}: {
  title: string;
  icon: string;
  reviews: GoalProgress;
  duration: GoalProgress;
}) {
  return (
    <View style={styles.goalCard}>
      <View style={styles.goalCardHeader}>
        <Text style={styles.goalCardIcon}>{icon}</Text>
        <Text style={styles.goalCardTitle}>{title}</Text>
      </View>

      <GoalProgressRow
        label="Kelime tekrarı"
        progress={reviews}
      />

      <View style={styles.goalCardDivider} />

      <GoalProgressRow
        label="Çalışma süresi"
        progress={duration}
        isDuration
      />
    </View>
  );
}

export default function StatisticsScreen() {
  const router = useRouter();

  const [stats, setStats] = useState<LearningStatistics>(EMPTY_STATS);
  const [dailyHistory, setDailyHistory] = useState<DailyReviewData[]>([]);
  const [weeklyHistory, setWeeklyHistory] = useState<WeeklyReviewData[]>([]);
  const [monthly, setMonthly] = useState<MonthlyStudySummary>(EMPTY_MONTHLY);
  const [performance, setPerformance] =
    useState<ReviewPerformance>(EMPTY_PERFORMANCE);

  const [dailyDuration, setDailyDuration] = useState(0);
  const [monthlyDuration, setMonthlyDuration] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);

  const [calendarHistory, setCalendarHistory] = useState<StudyCalendarDay[]>(
    []
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const [goalProgress, setGoalProgress] =
    useState<StudyGoalProgress | null>(null);

  const [loading, setLoading] = useState(true);

  const loadStatistics = useCallback(async () => {
    try {
      setLoading(true);

      const [
        learningResult,
        dailyResult,
        weeklyResult,
        monthlyResult,
        performanceResult,
        dailyDurationResult,
        monthlyDurationResult,
        totalDurationResult,
        calendarResult,
        goalProgressResult,
      ] = await Promise.all([
        getLearningStatistics(),
        getDailyReviewHistory(),
        getWeeklyReviewHistory(),
        getMonthlyStudySummary(),
        getReviewPerformance(),
        getDailyStudyDuration(),
        getMonthlyStudyDuration(),
        getTotalStudyDuration(),
        getStudyCalendarHistory(),
        getStudyGoalProgress(),
      ]);

      setStats(learningResult);
      setDailyHistory(dailyResult);
      setWeeklyHistory(weeklyResult);
      setMonthly(monthlyResult);
      setPerformance(performanceResult);

      setDailyDuration(dailyDurationResult);
      setMonthlyDuration(monthlyDurationResult);
      setTotalDuration(totalDurationResult);

      setCalendarHistory(calendarResult);
      setGoalProgress(goalProgressResult);

      if (calendarResult.length > 0) {
        setSelectedDate((currentDate) => {
          if (
            currentDate &&
            calendarResult.some((day) => day.date === currentDate)
          ) {
            return currentDate;
          }

          return calendarResult[calendarResult.length - 1].date;
        });
      }
    } catch (error) {
      console.error("İstatistikler yüklenemedi:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStatistics();
    }, [loadStatistics])
  );

  const masteredPercentage =
    stats.totalWords > 0
      ? Math.round((stats.masteredWords / stats.totalWords) * 100)
      : 0;

  const selectedCalendarDay =
    calendarHistory.find((day) => day.date === selectedDate) ?? null;

  const calendarOffset =
    calendarHistory.length > 0
      ? getCalendarOffset(calendarHistory[0].date)
      : 0;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>

          <View>
            <Text style={styles.headerTitle}>Öğrenme İstatistikleri</Text>
            <Text style={styles.headerSubtitle}>
              İngilizce gelişimini takip et
            </Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={COLORS.gold}
            style={styles.loader}
          />
        ) : (
          <>
            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>TOPLAM KELİME</Text>
              <Text style={styles.heroValue}>{stats.totalWords}</Text>
              <Text style={styles.heroDescription}>
                Kelime defterindeki toplam kelime sayısı
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Kelime durumları</Text>

              <View style={styles.statusGrid}>
                <View style={styles.statusCard}>
                  <View style={styles.statusIcon}>
                    <Text>📖</Text>
                  </View>
                  <Text style={styles.statusValue}>
                    {stats.learningWords}
                  </Text>
                  <Text style={styles.statusLabel}>Öğreniliyor</Text>
                </View>

                <View style={styles.statusCard}>
                  <View style={styles.statusIcon}>
                    <Text>🔄</Text>
                  </View>
                  <Text style={styles.statusValue}>
                    {stats.reviewingWords}
                  </Text>
                  <Text style={styles.statusLabel}>Tekrar ediliyor</Text>
                </View>

                <View style={styles.statusCard}>
                  <View style={styles.statusIcon}>
                    <Text>⭐</Text>
                  </View>
                  <Text style={styles.statusValue}>
                    {stats.masteredWords}
                  </Text>
                  <Text style={styles.statusLabel}>Öğrenildi</Text>
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Çalışma süreleri</Text>

              <View style={styles.durationCard}>
                <View style={styles.durationItem}>
                  <Text style={styles.durationIcon}>⏱️</Text>
                  <Text style={styles.durationValue}>
                    {formatStudyDuration(dailyDuration)}
                  </Text>
                  <Text style={styles.durationLabel}>Bugün</Text>
                </View>

                <View style={styles.durationDivider} />

                <View style={styles.durationItem}>
                  <Text style={styles.durationIcon}>📅</Text>
                  <Text style={styles.durationValue}>
                    {formatStudyDuration(monthlyDuration)}
                  </Text>
                  <Text style={styles.durationLabel}>Bu ay</Text>
                </View>

                <View style={styles.durationDivider} />

                <View style={styles.durationItem}>
                  <Text style={styles.durationIcon}>🏆</Text>
                  <Text style={styles.durationValue}>
                    {formatStudyDuration(totalDuration)}
                  </Text>
                  <Text style={styles.durationLabel}>Toplam</Text>
                </View>
              </View>

              <Text style={styles.durationDescription}>
                Kelime tekrar oturumlarında geçirilen toplam süre.
              </Text>
            </View>

            <View style={styles.section}>
              <View style={styles.goalSectionHeader}>
                <View style={styles.goalSectionTitleContainer}>
                  <Text style={styles.sectionTitle}>
                    Çalışma hedeflerim
                  </Text>
                  <Text style={styles.goalDescription}>
                    Günlük, haftalık ve aylık öğrenme hedeflerini takip et.
                  </Text>
                </View>

                <Pressable
                  style={styles.editGoalsButton}
                  onPress={() => router.push("/(main)/goals")}
                >
                  <Text style={styles.editGoalsButtonText}>Düzenle</Text>
                </Pressable>
              </View>

              {goalProgress && (
                <>
                  <GoalProgressCard
                    title="Günlük hedef"
                    icon="🎯"
                    reviews={goalProgress.dailyReviews}
                    duration={goalProgress.dailyDuration}
                  />

                  <GoalProgressCard
                    title="Haftalık hedef"
                    icon="📅"
                    reviews={goalProgress.weeklyReviews}
                    duration={goalProgress.weeklyDuration}
                  />

                  <GoalProgressCard
                    title="Aylık hedef"
                    icon="🏆"
                    reviews={goalProgress.monthlyReviews}
                    duration={goalProgress.monthlyDuration}
                  />
                </>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Son 30 gün</Text>

              <View style={styles.calendarCard}>
                <Text style={styles.calendarDescription}>
                  Çalışma yaptığın günleri görmek için takvimden bir gün seç.
                </Text>

                <View style={styles.calendarWeekdays}>
                  {WEEKDAYS.map((day) => (
                    <View key={day} style={styles.calendarWeekdayCell}>
                      <Text style={styles.calendarWeekdayText}>{day}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.calendarGrid}>
                  {Array.from({ length: calendarOffset }, (_, index) => (
                    <View
                      key={`empty-${index}`}
                      style={styles.calendarCell}
                    />
                  ))}

                  {calendarHistory.map((day) => {
                    const isSelected = day.date === selectedDate;
                    const dayNumber = Number(day.date.slice(-2));

                    return (
                      <View key={day.date} style={styles.calendarCell}>
                        <Pressable
                          style={[
                            styles.calendarDay,
                            day.studied && styles.calendarDayStudied,
                            isSelected && styles.calendarDaySelected,
                          ]}
                          onPress={() => setSelectedDate(day.date)}
                        >
                          <Text
                            style={[
                              styles.calendarDayNumber,
                              day.studied && styles.calendarDayNumberStudied,
                              isSelected && styles.calendarDayNumberSelected,
                            ]}
                          >
                            {dayNumber}
                          </Text>

                          {day.studied && (
                            <View
                              style={[
                                styles.calendarDot,
                                isSelected && styles.calendarDotSelected,
                              ]}
                            />
                          )}
                        </Pressable>
                      </View>
                    );
                  })}
                </View>

                <View style={styles.calendarLegend}>
                  <View style={styles.legendDot} />
                  <Text style={styles.legendText}>Çalışma yapılan gün</Text>
                </View>

                {selectedCalendarDay && (
                  <View style={styles.selectedDayCard}>
                    <Text style={styles.selectedDayTitle}>
                      {selectedCalendarDay.date.split("-").reverse().join(".")}
                    </Text>

                    <View style={styles.selectedDayStats}>
                      <View style={styles.selectedDayStat}>
                        <Text style={styles.selectedDayIcon}>📚</Text>
                        <Text style={styles.selectedDayValue}>
                          {selectedCalendarDay.reviews}
                        </Text>
                        <Text style={styles.selectedDayLabel}>
                          Kelime tekrarı
                        </Text>
                      </View>

                      <View style={styles.selectedDayDivider} />

                      <View style={styles.selectedDayStat}>
                        <Text style={styles.selectedDayIcon}>⏱️</Text>
                        <Text style={styles.selectedDayValue}>
                          {formatStudyDuration(
                            selectedCalendarDay.durationSeconds
                          )}
                        </Text>
                        <Text style={styles.selectedDayLabel}>
                          Çalışma süresi
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.selectedDayDescription}>
                      {selectedCalendarDay.studied
                        ? "Bu gün çalışma yaptın. Böyle devam et!"
                        : "Bu gün için kayıtlı bir çalışma bulunmuyor."}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Tekrar performansı</Text>

              <View style={styles.performanceCard}>
                <View style={styles.performanceRow}>
                  <View>
                    <Text style={styles.performanceLabel}>Toplam tekrar</Text>
                    <Text style={styles.performanceValue}>
                      {stats.totalReviews}
                    </Text>
                  </View>

                  <View style={styles.performanceDivider} />

                  <View>
                    <Text style={styles.performanceLabel}>Bugünkü tekrar</Text>
                    <Text style={styles.performanceValue}>
                      {stats.todayReviews}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Son 7 gün</Text>

              <View style={styles.chartCard}>
                <Text style={styles.chartDescription}>
                  Günlük kelime tekrarların
                </Text>
                <BarChart data={dailyHistory} valueKey="daily" />
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Haftalık gelişim</Text>

              <View style={styles.chartCard}>
                <Text style={styles.chartDescription}>
                  Son 4 haftadaki toplam tekrarların
                </Text>
                <BarChart data={weeklyHistory} valueKey="weekly" />
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Bu ayın özeti</Text>

              <View style={styles.monthlyGrid}>
                <View style={styles.monthlyCard}>
                  <Text style={styles.monthlyValue}>
                    {monthly.totalReviews}
                  </Text>
                  <Text style={styles.monthlyLabel}>Toplam tekrar</Text>
                </View>

                <View style={styles.monthlyCard}>
                  <Text style={styles.monthlyValue}>
                    {monthly.studiedDays}
                  </Text>
                  <Text style={styles.monthlyLabel}>Çalışılan gün</Text>
                </View>

                <View style={styles.monthlyCard}>
                  <Text style={styles.monthlyValue}>
                    {monthly.averageReviewsPerDay}
                  </Text>
                  <Text style={styles.monthlyLabel}>Günlük ortalama</Text>
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Tekrar başarı oranı</Text>

              <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                  <Text style={styles.progressLabel}>Genel başarı</Text>
                  <Text style={styles.progressPercentage}>
                    %{performance.successRate}
                  </Text>
                </View>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${performance.successRate}%` },
                    ]}
                  />
                </View>

                <View style={styles.successDetails}>
                  <View>
                    <Text style={styles.successValue}>
                      {performance.successfulReviews}
                    </Text>
                    <Text style={styles.successLabel}>Başarılı tekrar</Text>
                  </View>

                  <View>
                    <Text style={styles.failureValue}>
                      {performance.unsuccessfulReviews}
                    </Text>
                    <Text style={styles.successLabel}>
                      Zorlanılan tekrar
                    </Text>
                  </View>
                </View>

                <Text style={styles.progressDescription}>
                  3 ve üzeri puanlanan tekrarlar başarılı kabul edilir.
                </Text>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Öğrenme ilerlemesi</Text>

              <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                  <Text style={styles.progressLabel}>
                    Öğrenilen kelimeler
                  </Text>
                  <Text style={styles.progressPercentage}>
                    %{masteredPercentage}
                  </Text>
                </View>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${masteredPercentage}%` },
                    ]}
                  />
                </View>

                <Text style={styles.progressDescription}>
                  {stats.masteredWords} / {stats.totalWords} kelime öğrenildi
                </Text>
              </View>
            </View>

            <Pressable
              style={styles.actionButton}
              onPress={() => router.push("/(main)/vocabulary")}
            >
              <Text style={styles.actionButtonText}>
                Kelime Defterime Git →
              </Text>
            </Pressable>
          </>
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
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 25,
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
  headerTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: COLORS.navy,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  loader: {
    marginTop: 80,
  },
  heroCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 22,
    padding: 25,
    alignItems: "center",
  },
  heroLabel: {
    color: COLORS.goldLight,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
  },
  heroValue: {
    color: COLORS.surface,
    fontSize: 54,
    fontWeight: "800",
    marginVertical: 8,
  },
  heroDescription: {
    color: "#D4DCE8",
    fontSize: 12,
  },
  section: {
    marginTop: 27,
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 13,
  },
  statusGrid: {
    flexDirection: "row",
    gap: 10,
  },
  statusCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 17,
    paddingVertical: 17,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  statusIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 9,
  },
  statusValue: {
    fontSize: 23,
    fontWeight: "800",
    color: COLORS.navy,
  },
  statusLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 5,
    textAlign: "center",
  },
  durationCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    paddingVertical: 20,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  durationItem: {
    flex: 1,
    alignItems: "center",
  },
  durationIcon: {
    fontSize: 21,
    marginBottom: 9,
  },
  durationValue: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  durationLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 6,
  },
  durationDivider: {
    width: 1,
    height: 48,
    backgroundColor: COLORS.border,
  },
  durationDescription: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 9,
    marginLeft: 3,
  },
  goalSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  goalSectionTitleContainer: {
    flex: 1,
    marginRight: 10,
  },
  goalDescription: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: -5,
  },
  editGoalsButton: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 10,
  },
  editGoalsButtonText: {
    color: COLORS.surface,
    fontSize: 11,
    fontWeight: "800",
  },
  goalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 18,
    marginBottom: 12,
  },
  goalCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },
  goalCardIcon: {
    fontSize: 22,
  },
  goalCardTitle: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: "800",
  },
  goalProgressItem: {
    marginBottom: 16,
  },
  goalProgressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  goalProgressLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "700",
  },
  goalProgressPercentage: {
    color: COLORS.gold,
    fontSize: 14,
    fontWeight: "800",
  },
  goalProgressFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  goalProgressValue: {
    color: COLORS.textSecondary,
    fontSize: 10,
  },
  goalProgressRemaining: {
    color: COLORS.textSecondary,
    fontSize: 10,
  },
  goalCardDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 16,
  },
  calendarCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 15,
  },
  calendarDescription: {
    color: COLORS.textSecondary,
    fontSize: 11,
    lineHeight: 17,
    marginBottom: 17,
  },
  calendarWeekdays: {
    flexDirection: "row",
    marginBottom: 8,
  },
  calendarWeekdayCell: {
    width: "14.2857%",
    alignItems: "center",
  },
  calendarWeekdayText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: "700",
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  calendarCell: {
    width: "14.2857%",
    padding: 3,
  },
  calendarDay: {
    height: 39,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "transparent",
  },
  calendarDayStudied: {
    backgroundColor: "#C5A46D25",
  },
  calendarDaySelected: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.gold,
  },
  calendarDayNumber: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  calendarDayNumberStudied: {
    color: COLORS.navy,
    fontWeight: "800",
  },
  calendarDayNumberSelected: {
    color: COLORS.surface,
  },
  calendarDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.gold,
    position: "absolute",
    bottom: 4,
  },
  calendarDotSelected: {
    backgroundColor: COLORS.goldLight,
  },
  calendarLegend: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    gap: 7,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.gold,
  },
  legendText: {
    color: COLORS.textSecondary,
    fontSize: 10,
  },
  selectedDayCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 15,
    marginTop: 16,
  },
  selectedDayTitle: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 15,
  },
  selectedDayStats: {
    flexDirection: "row",
    alignItems: "center",
  },
  selectedDayStat: {
    flex: 1,
    alignItems: "center",
  },
  selectedDayIcon: {
    fontSize: 19,
    marginBottom: 6,
  },
  selectedDayValue: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "800",
  },
  selectedDayLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 5,
  },
  selectedDayDivider: {
    width: 1,
    height: 45,
    backgroundColor: COLORS.border,
  },
  selectedDayDescription: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 14,
    textAlign: "center",
  },
  performanceCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 22,
  },
  performanceRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  performanceLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  performanceValue: {
    fontSize: 29,
    fontWeight: "800",
    color: COLORS.navy,
    marginTop: 7,
  },
  performanceDivider: {
    width: 1,
    height: 48,
    backgroundColor: COLORS.border,
  },
  chartCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 18,
  },
  chartDescription: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginBottom: 18,
  },
  chartContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "flex-end",
    height: 175,
  },
  chartColumn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    height: "100%",
  },
  chartValue: {
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: "700",
    marginBottom: 6,
  },
  chartBarArea: {
    height: 130,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  chartBar: {
    width: 17,
    borderRadius: 7,
    minHeight: 3,
  },
  chartLabel: {
    color: COLORS.textSecondary,
    fontSize: 9,
    marginTop: 9,
  },
  monthlyGrid: {
    flexDirection: "row",
    gap: 9,
  },
  monthlyCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingVertical: 19,
    paddingHorizontal: 6,
    alignItems: "center",
  },
  monthlyValue: {
    color: COLORS.navy,
    fontSize: 24,
    fontWeight: "800",
  },
  monthlyLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    textAlign: "center",
    marginTop: 6,
  },
  progressCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 20,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressLabel: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "700",
  },
  progressPercentage: {
    color: COLORS.gold,
    fontSize: 17,
    fontWeight: "800",
  },
  progressTrack: {
    height: 9,
    backgroundColor: COLORS.surfaceSecondary,
    borderRadius: 10,
    overflow: "hidden",
    marginTop: 15,
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.gold,
    borderRadius: 10,
  },
  successDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
  },
  successValue: {
    color: COLORS.success,
    fontSize: 19,
    fontWeight: "800",
  },
  failureValue: {
    color: COLORS.danger,
    fontSize: 19,
    fontWeight: "800",
  },
  successLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  progressDescription: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 12,
  },
  actionButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 15,
    padding: 17,
    alignItems: "center",
    marginTop: 28,
  },
  actionButtonText: {
    color: COLORS.surface,
    fontSize: 13,
    fontWeight: "700",
  },
});

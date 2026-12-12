
import { useCallback, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";

import { COLORS } from "../../constants/colors";
import { getDueVocabularyCount } from "../../repositories/review.repository";
import {
  getDailyStudyProgress,
  getStudyStreak,
  type DailyStudyProgress,
  type StudyStreak,
} from "../../repositories/statistics.repository";

const INITIAL_PROGRESS: DailyStudyProgress = {
  completed: 0,
  goal: 20,
  percentage: 0,
  remaining: 20,
};

const INITIAL_STREAK: StudyStreak = {
  currentStreak: 0,
  longestStreak: 0,
  studiedToday: false,
  lastStudyDate: null,
};

export default function HomeScreen() {
  const router = useRouter();

  const [dueCount, setDueCount] = useState(0);
  const [dailyProgress, setDailyProgress] =
    useState<DailyStudyProgress>(INITIAL_PROGRESS);
  const [streak, setStreak] =
    useState<StudyStreak>(INITIAL_STREAK);

  const loadHomeData = useCallback(async () => {
    try {
      const [count, progress, studyStreak] = await Promise.all([
        getDueVocabularyCount(),
        getDailyStudyProgress(),
        getStudyStreak(),
      ]);

      setDueCount(count);
      setDailyProgress(progress);
      setStreak(studyStreak);
    } catch (error) {
      console.error("Ana sayfa verileri yüklenemedi:", error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHomeData();
    }, [loadHomeData])
  );

  const getProgressDescription = () => {
    if (dailyProgress.remaining === 0) {
      return "Günlük hedefini tamamladın. Harika iş çıkardın!";
    }

    if (dailyProgress.completed > 0) {
      return `Günlük hedefine ulaşmak için ${dailyProgress.remaining} tekrar daha yapabilirsin.`;
    }

    return "Bugün henüz çalışmaya başlamadın.";
  };

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "bottom"]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Üst başlık */}
        <View style={styles.header}>
          <Text style={styles.logo}>EngliStep</Text>

          <Pressable
            style={styles.profile}
            onPress={() => router.push("/(main)/settings")}
          >
            <Text style={styles.profileText}>⚙</Text>
          </Pressable>
        </View>

        {/* Karşılama kartı */}
        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeLabel}>
            ingilizce yolculuğuna hoş geldin!
          </Text>

          <Text style={styles.welcomeTitle}>
            Her gün biraz daha ileri.
          </Text>

          <Text style={styles.welcomeDescription}>
            Kelimelerini öğren, cümlelerini geliştir
            ve İngilizce yolculuğuna devam et.
          </Text>
        </View>

        {/* Günlük hedef */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Günlük hedefin
          </Text>

          <Text style={styles.goalText}>
            {dailyProgress.completed} / {dailyProgress.goal} tekrar
          </Text>
        </View>

        <View style={styles.progressCard}>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(
                    100,
                    Math.max(0, dailyProgress.percentage)
                  )}%`,
                },
              ]}
            />
          </View>

          <Text style={styles.progressDescription}>
            {getProgressDescription()}
          </Text>
        </View>

        {/* Çalışma serisi */}
        <View style={styles.streakCard}>
          <View style={styles.streakHeader}>
            <View>
              <Text style={styles.streakTitle}>
                Çalışma serin
              </Text>

              <Text style={styles.streakSubtitle}>
                Her gün bir adım daha ileri.
              </Text>
            </View>

            <Text style={styles.streakFire}>🔥</Text>
          </View>

          <View style={styles.streakStats}>
            <View style={styles.streakStat}>
              <Text style={styles.streakNumber}>
                {streak.currentStreak}
              </Text>

              <Text style={styles.streakLabel}>
                Mevcut seri
              </Text>

              <Text style={styles.streakUnit}>gün</Text>
            </View>

            <View style={styles.streakDivider} />

            <View style={styles.streakStat}>
              <Text style={styles.streakNumber}>
                {streak.longestStreak}
              </Text>

              <Text style={styles.streakLabel}>
                En uzun seri
              </Text>

              <Text style={styles.streakUnit}>gün</Text>
            </View>
          </View>

          <View style={styles.streakStatus}>
            <Text style={styles.streakStatusIcon}>
              {streak.studiedToday ? "✓" : "○"}
            </Text>

            <Text style={styles.streakStatusText}>
              {streak.studiedToday
                ? "Bugünkü çalışmanı tamamladın. Serin devam ediyor!"
                : "Bugün henüz çalışmadın. Bir tekrar yaparak serini koru."}
            </Text>
          </View>
        </View>

        {/* Akıllı tekrar */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Akıllı kelime tekrarı
          </Text>

          <Text style={styles.dueCount}>
            {dueCount} kelime
          </Text>
        </View>

        <View style={styles.reviewCard}>
          <View style={styles.reviewTop}>
            <View style={styles.reviewIcon}>
              <Text style={styles.reviewEmoji}>🧠</Text>
            </View>

            <View style={styles.reviewInfo}>
              <Text style={styles.reviewTitle}>
                {dueCount > 0
                  ? "Tekrar zamanı geldi!"
                  : "Her şey yolunda!"}
              </Text>

              <Text style={styles.reviewDescription}>
                {dueCount > 0
                  ? `${dueCount} kelime tekrarını bekliyor. Öğrendiklerini pekiştirmek için çalışmaya başla.`
                  : "Şu anda tekrar bekleyen kelimen bulunmuyor. Yeni kelimeler öğrenmeye devam et."}
              </Text>
            </View>
          </View>

          <Pressable
            style={[
              styles.reviewButton,
              dueCount === 0 && styles.reviewButtonDisabled,
            ]}
            disabled={dueCount === 0}
            onPress={() => router.push("/(main)/review")}
          >
            <Text style={styles.reviewButtonText}>
              Kelime Tekrarına Başla
            </Text>

            <Text style={styles.reviewButtonArrow}>›</Text>
          </Pressable>
        </View>

        {/* Öğrenme merkezleri */}
        <Text style={styles.sectionTitle}>
          Öğrenme merkezlerin
        </Text>

        <Pressable
          style={styles.featureCard}
          onPress={() => router.push("/(main)/vocabulary")}
        >
          <Text style={styles.featureEmoji}>📚</Text>

          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>
              Kelime Defterim
            </Text>

            <Text style={styles.featureDescription}>
              Yeni kelimeler ekle ve kendi sözlüğünü oluştur.
            </Text>
          </View>

          <Text style={styles.cardArrow}>›</Text>
        </Pressable>

        <Pressable
          style={styles.featureCard}
          onPress={() => {
            if (dueCount > 0) {
              router.push("/(main)/review");
            } else {
              router.push("/(main)/vocabulary");
            }
          }}
        >
          <Text style={styles.featureEmoji}>🧠</Text>

          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>
              Akıllı Tekrar
            </Text>

            <Text style={styles.featureDescription}>
              Öğrendiğin kelimeleri doğru zamanda tekrar et.
            </Text>
          </View>

          <Text style={styles.cardArrow}>›</Text>
        </Pressable>

        <Pressable
          style={styles.featureCard}
          onPress={() => router.push("/(main)/quiz")}
        >
          <Text style={styles.featureEmoji}>✍️</Text>

          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>
              Kelime Testleri
            </Text>

            <Text style={styles.featureDescription}>
              Kelimelerini dört seçenekli testlerle pekiştir ve
              bilgini ölç.
            </Text>
          </View>

          <Text style={styles.cardArrow}>›</Text>
        </Pressable>

        <Pressable
          style={styles.featureCard}
          onPress={() => router.push("/(main)/ai")}
        >
          <Text style={styles.featureEmoji}>✨</Text>

          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>
              EngliStep AI
            </Text>

            <Text style={styles.featureDescription}>
              Yapay zekâ ile İngilizceni geliştir.
            </Text>
          </View>

          <Text style={styles.cardArrow}>›</Text>
        </Pressable>

        <Pressable
          style={styles.featureCard}
          onPress={() => router.push("/(main)/materials")}
        >
          <Text style={styles.featureEmoji}>📁</Text>

          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>
              Materyallerim
            </Text>

            <Text style={styles.featureDescription}>
              PDF, fotoğraf ve ders notlarını sakla.
            </Text>
          </View>

          <Text style={styles.cardArrow}>›</Text>
        </Pressable>

        <Pressable
          style={styles.featureCard}
          onPress={() => router.push("/(main)/statistics")}
        >
          <Text style={styles.featureEmoji}>📊</Text>

          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>
              İstatistiklerim
            </Text>

            <Text style={styles.featureDescription}>
              Öğrenme ilerlemeni ve tekrar performansını takip et.
            </Text>
          </View>

          <Text style={styles.cardArrow}>›</Text>
        </Pressable>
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
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 40,
  },
  header: {
    height: 60,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 28,
    position: "relative",
  },
  logo: {
    color: COLORS.navy,
    fontSize: 30,
    fontWeight: "800",
    textAlign: "center",
  },
  profile: {
    position: "absolute",
    right: 0,
    top: 7,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.navy,
    justifyContent: "center",
    alignItems: "center",
  },
  profileText: {
    color: COLORS.goldLight,
    fontSize: 25,
    fontWeight: "700",
  },
  welcomeCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 22,
    padding: 24,
    marginBottom: 28,
  },
  welcomeLabel: {
    color: COLORS.goldLight,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.8,
  },
  welcomeTitle: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "800",
    marginTop: 16,
  },
  welcomeDescription: {
    color: "#D5DCE7",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 14,
  },
  goalText: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: "700",
  },
  dueCount: {
    color: COLORS.gold,
    fontSize: 13,
    fontWeight: "800",
  },
  progressCard: {
    backgroundColor: COLORS.surface,
    padding: 18,
    borderRadius: 16,
    marginBottom: 18,
  },
  progressTrack: {
    height: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSecondary,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.gold,
  },
  progressDescription: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 12,
  },
  streakCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 18,
    padding: 20,
    marginBottom: 28,
  },
  streakHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  streakTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  streakSubtitle: {
    color: "#D5DCE7",
    fontSize: 12,
    marginTop: 5,
  },
  streakFire: {
    fontSize: 32,
  },
  streakStats: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 22,
    marginBottom: 20,
  },
  streakStat: {
    flex: 1,
    alignItems: "center",
  },
  streakNumber: {
    color: COLORS.goldLight,
    fontSize: 32,
    fontWeight: "800",
  },
  streakLabel: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 5,
  },
  streakUnit: {
    color: "#D5DCE7",
    fontSize: 11,
    marginTop: 2,
  },
  streakDivider: {
    width: 1,
    height: 65,
    backgroundColor: "#FFFFFF30",
  },
  streakStatus: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF12",
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  streakStatusIcon: {
    color: COLORS.goldLight,
    fontSize: 17,
    fontWeight: "800",
  },
  streakStatusText: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 11,
    lineHeight: 17,
  },
  reviewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 18,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reviewTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  reviewIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: COLORS.surfaceSecondary,
    justifyContent: "center",
    alignItems: "center",
  },
  reviewEmoji: {
    fontSize: 25,
  },
  reviewInfo: {
    flex: 1,
  },
  reviewTitle: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: "800",
  },
  reviewDescription: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },
  reviewButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 13,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  reviewButtonDisabled: {
    backgroundColor: COLORS.textSecondary,
    opacity: 0.65,
  },
  reviewButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  reviewButtonArrow: {
    color: COLORS.goldLight,
    fontSize: 22,
    marginLeft: 8,
    marginTop: -2,
  },
  featureCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 17,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  featureEmoji: {
    fontSize: 27,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: "700",
  },
  featureDescription: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  cardArrow: {
    color: COLORS.gold,
    fontSize: 25,
    fontWeight: "600",
  },
});

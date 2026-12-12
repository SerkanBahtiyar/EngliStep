
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import { COLORS } from "../../constants/colors";
import {
  getStudyGoals,
  updateStudyGoals,
  type StudyGoals,
} from "../../repositories/goals.repository";

type GoalFieldProps = {
  label: string;
  description: string;
  value: string;
  onChangeText: (value: string) => void;
  suffix: string;
};

function GoalField({
  label,
  description,
  value,
  onChangeText,
  suffix,
}: GoalFieldProps) {
  return (
    <View style={styles.fieldContainer}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldDescription}>{description}</Text>

      <View style={styles.inputWrapper}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          keyboardType="number-pad"
          maxLength={5}
          placeholder="20"
          placeholderTextColor={COLORS.textSecondary}
        />
        <Text style={styles.inputSuffix}>{suffix}</Text>
      </View>
    </View>
  );
}

function secondsToMinutes(seconds: number): string {
  return String(Math.round(seconds / 60));
}

export default function GoalsScreen() {
  const router = useRouter();

  const [goals, setGoals] = useState<StudyGoals | null>(null);
  const [dailyReviews, setDailyReviews] = useState("20");
  const [dailyMinutes, setDailyMinutes] = useState("10");
  const [weeklyReviews, setWeeklyReviews] = useState("140");
  const [weeklyMinutes, setWeeklyMinutes] = useState("70");
  const [monthlyReviews, setMonthlyReviews] = useState("600");
  const [monthlyMinutes, setMonthlyMinutes] = useState("300");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadGoals();
  }, []);

  async function loadGoals() {
    try {
      const result = await getStudyGoals();

      setGoals(result);
      setDailyReviews(String(result.dailyReviewTarget));
      setDailyMinutes(secondsToMinutes(result.dailyDurationTarget));
      setWeeklyReviews(String(result.weeklyReviewTarget));
      setWeeklyMinutes(secondsToMinutes(result.weeklyDurationTarget));
      setMonthlyReviews(String(result.monthlyReviewTarget));
      setMonthlyMinutes(secondsToMinutes(result.monthlyDurationTarget));
    } catch (error) {
      console.error("Hedefler yüklenemedi:", error);
      Alert.alert("Hata", "Çalışma hedefleri yüklenemedi.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSave() {
    Keyboard.dismiss();

    const values = [
      dailyReviews,
      dailyMinutes,
      weeklyReviews,
      weeklyMinutes,
      monthlyReviews,
      monthlyMinutes,
    ];

    if (values.some((value) => !value.trim() || !/^\d+$/.test(value))) {
      Alert.alert("Eksik bilgi", "Lütfen tüm alanlara geçerli sayılar gir.");
      return;
    }

    const parsed = values.map(Number);

    if (parsed.some((value) => !Number.isSafeInteger(value) || value < 1 || value > 99999)) {
      Alert.alert(
        "Geçersiz hedef",
        "Hedefler 1 ile 99.999 arasında olmalıdır."
      );
      return;
    }

    const updatedGoals: StudyGoals = {
      dailyReviewTarget: parsed[0],
      dailyDurationTarget: parsed[1] * 60,
      weeklyReviewTarget: parsed[2],
      weeklyDurationTarget: parsed[3] * 60,
      monthlyReviewTarget: parsed[4],
      monthlyDurationTarget: parsed[5] * 60,
    };

    setIsSaving(true);

    try {
      await updateStudyGoals(updatedGoals);
      setGoals(updatedGoals);
      Alert.alert("Başarılı", "Çalışma hedeflerin güncellendi.", [
        {
          text: "Tamam",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Hedefler kaydedilemedi:", error);
      Alert.alert("Hata", "Çalışma hedefleri kaydedilemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading || !goals) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.gold} />
        <Text style={styles.loadingText}>Hedeflerin yükleniyor...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>‹</Text>
          </Pressable>

          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Çalışma Hedefleri</Text>
            <Text style={styles.headerSubtitle}>
              Öğrenme temponu kendine göre belirle.
            </Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>🎯</Text>
          <View style={styles.infoTextContainer}>
            <Text style={styles.infoTitle}>Kendi hedeflerini belirle</Text>
            <Text style={styles.infoDescription}>
              Günlük, haftalık ve aylık çalışma hedeflerini düzenleyebilirsin.
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Günlük hedefler</Text>
          <GoalField
            label="Kelime tekrarı"
            description="Her gün tekrar etmek istediğin kelime sayısı."
            value={dailyReviews}
            onChangeText={setDailyReviews}
            suffix="kelime"
          />
          <GoalField
            label="Çalışma süresi"
            description="Her gün ayırmak istediğin süre."
            value={dailyMinutes}
            onChangeText={setDailyMinutes}
            suffix="dakika"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Haftalık hedefler</Text>
          <GoalField
            label="Kelime tekrarı"
            description="Bir haftada tamamlamak istediğin tekrar sayısı."
            value={weeklyReviews}
            onChangeText={setWeeklyReviews}
            suffix="kelime"
          />
          <GoalField
            label="Çalışma süresi"
            description="Haftalık ayırmak istediğin toplam süre."
            value={weeklyMinutes}
            onChangeText={setWeeklyMinutes}
            suffix="dakika"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Aylık hedefler</Text>
          <GoalField
            label="Kelime tekrarı"
            description="Bir ayda tamamlamak istediğin tekrar sayısı."
            value={monthlyReviews}
            onChangeText={setMonthlyReviews}
            suffix="kelime"
          />
          <GoalField
            label="Çalışma süresi"
            description="Aylık ayırmak istediğin toplam süre."
            value={monthlyMinutes}
            onChangeText={setMonthlyMinutes}
            suffix="dakika"
          />
        </View>

        <Pressable
          style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color={COLORS.surface} />
          ) : (
            <Text style={styles.saveButtonText}>Hedefleri Kaydet</Text>
          )}
        </Pressable>

        <Text style={styles.footerText}>
          Değişikliklerin kaydedildiğinde istatistiklerine otomatik yansır.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backButtonText: {
    color: COLORS.navy,
    fontSize: 32,
    lineHeight: 36,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    color: COLORS.navy,
    fontSize: 23,
    fontWeight: "800",
  },
  headerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.navy,
    borderRadius: 18,
    padding: 18,
    marginBottom: 24,
  },
  infoIcon: {
    fontSize: 30,
    marginRight: 14,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTitle: {
    color: COLORS.goldLight,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 5,
  },
  infoDescription: {
    color: "#E3E8F0",
    fontSize: 13,
    lineHeight: 19,
  },
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 18,
  },
  fieldContainer: {
    marginBottom: 18,
  },
  fieldLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "700",
  },
  fieldDescription: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
    marginBottom: 9,
  },
  inputWrapper: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "700",
    paddingVertical: 12,
  },
  inputSuffix: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  saveButton: {
    minHeight: 54,
    backgroundColor: COLORS.navy,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  saveButtonDisabled: {
    opacity: 0.65,
  },
  saveButtonText: {
    color: COLORS.surface,
    fontSize: 15,
    fontWeight: "800",
  },
  footerText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: "center",
    marginTop: 14,
    lineHeight: 18,
  },
});

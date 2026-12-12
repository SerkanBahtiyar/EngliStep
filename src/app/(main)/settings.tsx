
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { COLORS } from "../../constants/colors";
import {
  NOTIFICATION_SETTINGS_KEYS,
  syncStudyNotifications,
  requestNotificationPermission,
  requestExactAlarmPermission,
  hasNotificationPermission,
  hasExactAlarmPermission,
} from "../../lib/notifications";

type ReminderType = "daily" | "vocabulary" | "goal";

export default function SettingsScreen() {
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(true);
  const [isEnabled, setIsEnabled] = useState(false);
  const [isVocabularyEnabled, setIsVocabularyEnabled] = useState(false);
  const [isGoalEnabled, setIsGoalEnabled] = useState(false);

  const [reminderTime, setReminderTime] = useState("09:00");
  const [isSaving, setIsSaving] = useState(false);

  const [hasNotificationAccess, setHasNotificationAccess] = useState(false);
  const [hasExactAlarmAccess, setHasExactAlarmAccess] = useState(true);

  const refreshPermissionStatus = useCallback(async () => {
    try {
      const [notificationPermission, exactAlarmPermission] =
        await Promise.all([
          hasNotificationPermission(),
          hasExactAlarmPermission(),
        ]);

      setHasNotificationAccess(notificationPermission);
      setHasExactAlarmAccess(exactAlarmPermission);

      return notificationPermission && exactAlarmPermission;
    } catch (error) {
      console.error("Bildirim izinleri kontrol edilemedi:", error);
      setHasNotificationAccess(false);
      setHasExactAlarmAccess(false);
      return false;
    }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const [
        savedEnabled,
        savedVocabularyEnabled,
        savedGoalEnabled,
        savedTime,
      ] = await Promise.all([
        AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEYS.dailyEnabled),
        AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEYS.vocabularyEnabled),
        AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEYS.goalEnabled),
        AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEYS.time),
      ]);

      // Kullanıcının tercihleri sistem izinlerinden bağımsız saklanır.
      setIsEnabled(savedEnabled === "true");
      setIsVocabularyEnabled(savedVocabularyEnabled === "true");
      setIsGoalEnabled(savedGoalEnabled === "true");
      setReminderTime(savedTime ?? "09:00");

      await refreshPermissionStatus();
    } catch (error) {
      console.error("Ayarlar yüklenemedi:", error);
      Alert.alert("Hata", "Ayarlar yüklenirken bir sorun oluştu.");
    } finally {
      setIsLoading(false);
    }
  }, [refreshPermissionStatus]);

  useEffect(() => {
    loadSettings();

    const subscription = AppState.addEventListener(
      "change",
      async (nextState) => {
        if (nextState === "active") {
          const hasAllPermissions =
            await refreshPermissionStatus();

          // Kullanıcı telefon ayarlarından izinleri açtıysa
          // bildirimleri yeniden planla.
          if (hasAllPermissions) {
            try {
              await syncStudyNotifications();
            } catch (error) {
              console.error(
                "Bildirimler yeniden planlanamadı:",
                error
              );
            }
          }
        }
      }
    );

    return () => {
      subscription.remove();
    };
  }, [loadSettings, refreshPermissionStatus]);

  function parseReminderTime(): {
    hour: number;
    minute: number;
  } | null {
    const match = reminderTime.match(
      /^([01]\d|2[0-3]):([0-5]\d)$/
    );

    if (!match) {
      return null;
    }

    return {
      hour: Number(match[1]),
      minute: Number(match[2]),
    };
  }

  async function handleToggle(
    type: ReminderType,
    value: boolean
  ) {
    if (isSaving) {
      return;
    }

    const parsedTime = parseReminderTime();

    if (value && !parsedTime) {
      Alert.alert(
        "Geçersiz saat",
        "Lütfen 24 saat formatında geçerli bir saat gir. Örnek: 09:30"
      );
      return;
    }

    setIsSaving(true);

    try {
      if (value) {
        const notificationPermission =
          await requestNotificationPermission();

        if (!notificationPermission) {
          await refreshPermissionStatus();

          Alert.alert(
            "Bildirim izni gerekli",
            "EngliStep bildirimlerine izin vermelisin. Telefonunun uygulama ayarlarından bildirim iznini açabilirsin."
          );
          return;
        }

        const exactAlarmPermission =
          await requestExactAlarmPermission();

        if (!exactAlarmPermission) {
          await refreshPermissionStatus();

          Alert.alert(
            "Kesin alarm izni gerekli",
            "Belirlediğin saatte bildirim alabilmek için Android ayarlarından EngliStep için Alarmlar ve hatırlatıcılar iznini açmalısın."
          );
          return;
        }
      }

      let settingKey: string;

      if (type === "daily") {
        settingKey = NOTIFICATION_SETTINGS_KEYS.dailyEnabled;
      } else if (type === "vocabulary") {
        settingKey = NOTIFICATION_SETTINGS_KEYS.vocabularyEnabled;
      } else {
        settingKey = NOTIFICATION_SETTINGS_KEYS.goalEnabled;
      }

      await AsyncStorage.setItem(settingKey, String(value));

      if (type === "daily") {
        setIsEnabled(value);
      } else if (type === "vocabulary") {
        setIsVocabularyEnabled(value);
      } else {
        setIsGoalEnabled(value);
      }

      await syncStudyNotifications();

      Alert.alert(
        "Kaydedildi",
        value
          ? "Bildirim tercihin etkinleştirildi."
          : "Bildirim tercihin kapatıldı."
      );
    } catch (error) {
      console.error("Bildirim ayarı değiştirilemedi:", error);

      Alert.alert(
        "Hata",
        "Bildirim ayarı değiştirilirken bir sorun oluştu."
      );

      await loadSettings();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSaveTime() {
    if (isSaving) {
      return;
    }

    const parsedTime = parseReminderTime();

    if (!parsedTime) {
      Alert.alert(
        "Geçersiz saat",
        "Lütfen 09:30 gibi geçerli bir saat gir."
      );
      return;
    }

    setIsSaving(true);

    try {
      await AsyncStorage.setItem(
        NOTIFICATION_SETTINGS_KEYS.time,
        reminderTime
      );

      await syncStudyNotifications();

      Alert.alert(
        "Kaydedildi",
        `Bildirim saatin ${reminderTime} olarak güncellendi.`
      );
    } catch (error) {
      console.error("Hatırlatma saati kaydedilemedi:", error);
      Alert.alert("Hata", "Hatırlatma saati kaydedilemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRefreshPermissions() {
    if (isSaving) {
      return;
    }

    setIsSaving(true);

    try {
      const notificationPermission =
        await requestNotificationPermission();

      if (!notificationPermission) {
        await refreshPermissionStatus();

        Alert.alert(
          "Bildirim izni verilmedi",
          "Telefon ayarlarından EngliStep bildirimlerine izin vermelisin."
        );
        return;
      }

      const exactAlarmPermission =
        await requestExactAlarmPermission();

      if (!exactAlarmPermission) {
        await refreshPermissionStatus();

        Alert.alert(
          "Kesin alarm izni gerekli",
          "Android ayarlarından EngliStep için Alarmlar ve hatırlatıcılar iznini açmalısın."
        );
        return;
      }

      await refreshPermissionStatus();
      await syncStudyNotifications();

      Alert.alert(
        "İzinler kontrol edildi",
        "Bildirim izinlerin aktif. Açık olan hatırlatıcıların yeniden planlandı."
      );
    } catch (error) {
      console.error("Bildirim izinleri güncellenemedi:", error);

      Alert.alert(
        "Hata",
        "Bildirim izinleri kontrol edilirken bir sorun oluştu."
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.gold} />
      </SafeAreaView>
    );
  }

  const hasAnyReminder =
    isEnabled || isVocabularyEnabled || isGoalEnabled;

  const permissionsMissing =
    hasAnyReminder &&
    (!hasNotificationAccess || !hasExactAlarmAccess);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>‹  Geri</Text>
        </Pressable>

        <Text style={styles.eyebrow}>KİŞİSELLEŞTİRME</Text>

        <Text style={styles.title}>Ayarlar</Text>

        <Text style={styles.subtitle}>
          Öğrenme deneyimini kendi alışkanlıklarına göre düzenle.
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bildirimler</Text>

          <View style={styles.settingCard}>
            <NotificationOption
              icon="🔔"
              title="Günlük çalışma hatırlatıcısı"
              description="İngilizce çalışma zamanın geldiğinde sana hatırlatalım."
              value={isEnabled}
              disabled={isSaving}
              onChange={(value) => handleToggle("daily", value)}
            />

            <View style={styles.divider} />

            <NotificationOption
              icon="📚"
              title="Kelime tekrarı hatırlatıcısı"
              description="Tekrar zamanı gelen kelimelerin olduğunda seni bilgilendirelim."
              value={isVocabularyEnabled}
              disabled={isSaving}
              onChange={(value) =>
                handleToggle("vocabulary", value)
              }
            />

            <View style={styles.divider} />

            <NotificationOption
              icon="🎯"
              title="Günlük hedef hatırlatıcısı"
              description="Günlük kelime veya çalışma süresi hedefin tamamlanmadığında hatırlatalım."
              value={isGoalEnabled}
              disabled={isSaving}
              onChange={(value) => handleToggle("goal", value)}
            />

            <View style={styles.divider} />

            <Text style={styles.fieldLabel}>
              Hatırlatma saati
            </Text>

            <View style={styles.timeRow}>
              <TextInput
                style={styles.timeInput}
                value={reminderTime}
                onChangeText={setReminderTime}
                placeholder="09:00"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="numbers-and-punctuation"
                maxLength={5}
                editable={!isSaving}
              />

              <Pressable
                style={[
                  styles.saveButton,
                  isSaving && styles.disabledButton,
                ]}
                onPress={handleSaveTime}
                disabled={isSaving}
              >
                <Text style={styles.saveButtonText}>
                  {isSaving ? "Kaydediliyor..." : "Saati kaydet"}
                </Text>
              </Pressable>
            </View>

            <Text style={styles.helperText}>
              Tüm bildirimler için ortak saat kullanılır. Örnek:
              08:30 veya 21:00.
            </Text>
          </View>
        </View>

        <View style={styles.permissionCard}>
          <View style={styles.permissionHeader}>
            <Text style={styles.permissionTitle}>
              Sistem izinleri
            </Text>

            <View
              style={[
                styles.permissionBadge,
                permissionsMissing
                  ? styles.permissionBadgeWarning
                  : styles.permissionBadgeSuccess,
              ]}
            >
              <Text
                style={[
                  styles.permissionBadgeText,
                  permissionsMissing
                    ? styles.permissionBadgeWarningText
                    : styles.permissionBadgeSuccessText,
                ]}
              >
                {permissionsMissing
                  ? "İzin gerekli"
                  : "Kontrol edildi"}
              </Text>
            </View>
          </View>

          <PermissionRow
            title="Bildirim izni"
            granted={hasNotificationAccess}
          />

          <PermissionRow
            title="Kesin alarm izni"
            granted={hasExactAlarmAccess}
          />

          <Text style={styles.permissionDescription}>
            Telefon ayarlarından izinleri değiştirdiğinde bu bölüm
            otomatik olarak yeniden kontrol edilir.
          </Text>

          <Pressable
            style={[
              styles.permissionButton,
              isSaving && styles.disabledButton,
            ]}
            onPress={handleRefreshPermissions}
            disabled={isSaving}
          >
            <Text style={styles.permissionButtonText}>
              {isSaving ? "Kontrol ediliyor..." : "İzinleri kontrol et"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>
            Küçük adımlar, büyük gelişim.
          </Text>

          <Text style={styles.infoText}>
            Düzenli tekrar ve hedeflerini takip etmek, İngilizce
            öğrenme sürecinde istikrarlı ilerlemene yardımcı olur.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type NotificationOptionProps = {
  icon: string;
  title: string;
  description: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
};

function NotificationOption({
  icon,
  title,
  description,
  value,
  disabled,
  onChange,
}: NotificationOptionProps) {
  return (
    <View style={styles.settingHeader}>
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>{icon}</Text>
      </View>

      <View style={styles.settingInfo}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDescription}>
          {description}
        </Text>
      </View>

      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{
          false: COLORS.border,
          true: COLORS.goldLight,
        }}
        thumbColor={value ? COLORS.gold : "#FFFFFF"}
      />
    </View>
  );
}

function PermissionRow({
  title,
  granted,
}: {
  title: string;
  granted: boolean;
}) {
  return (
    <View style={styles.permissionRow}>
      <Text style={styles.permissionRowTitle}>{title}</Text>

      <Text
        style={[
          styles.permissionStatus,
          granted ? styles.permissionGranted : styles.permissionDenied,
        ]}
      >
        {granted ? "İzin verildi" : "İzin verilmedi"}
      </Text>
    </View>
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
  content: {
    padding: 22,
    paddingBottom: 40,
  },
  backButton: {
    alignSelf: "flex-start",
    paddingVertical: 10,
    paddingRight: 16,
    marginBottom: 24,
  },
  backText: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "600",
  },
  eyebrow: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 8,
  },
  title: {
    color: COLORS.navy,
    fontSize: 32,
    fontWeight: "800",
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 8,
    marginBottom: 32,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 14,
  },
  settingCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  settingHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    fontSize: 21,
  },
  settingInfo: {
    flex: 1,
  },
  settingTitle: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "700",
  },
  settingDescription: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 20,
  },
  fieldLabel: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 10,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  timeInput: {
    flex: 1,
    height: 48,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: "700",
  },
  saveButton: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: COLORS.navy,
    justifyContent: "center",
    alignItems: "center",
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  helperText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 9,
  },
  permissionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 24,
  },
  permissionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },
  permissionTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "700",
  },
  permissionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  permissionBadgeWarning: {
    backgroundColor: "#FFF1DF",
  },
  permissionBadgeSuccess: {
    backgroundColor: "#E5F3EC",
  },
  permissionBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  permissionBadgeWarningText: {
    color: "#A66B21",
  },
  permissionBadgeSuccessText: {
    color: COLORS.success,
  },
  permissionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  permissionRowTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "600",
  },
  permissionStatus: {
    fontSize: 12,
    fontWeight: "700",
  },
  permissionGranted: {
    color: COLORS.success,
  },
  permissionDenied: {
    color: COLORS.danger,
  },
  permissionDescription: {
    color: COLORS.textSecondary,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 12,
  },
  permissionButton: {
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.navy,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 14,
  },
  permissionButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  infoCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 20,
    padding: 20,
  },
  infoTitle: {
    color: COLORS.goldLight,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 8,
  },
  infoText: {
    color: "#FFFFFF",
    fontSize: 13,
    lineHeight: 21,
    opacity: 0.9,
  },
});

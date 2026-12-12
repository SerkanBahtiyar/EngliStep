
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { getDatabase } from "../database/database";
import { getStudyGoalProgress } from "../repositories/goals.repository";

const DAILY_REMINDER_CHANNEL = "daily-study-reminder";

const DAILY_REMINDER_TYPE = "daily-study-reminder";
const VOCABULARY_REMINDER_TYPE = "vocabulary-review-reminder";
const GOAL_REMINDER_TYPE = "daily-goal-reminder";

const MANAGED_NOTIFICATION_TYPES = [
  DAILY_REMINDER_TYPE,
  VOCABULARY_REMINDER_TYPE,
  GOAL_REMINDER_TYPE,
];

export const NOTIFICATION_SETTINGS_KEYS = {
  dailyEnabled: "@englistep_reminder_enabled",
  vocabularyEnabled: "@englistep_vocabulary_reminder_enabled",
  goalEnabled: "@englistep_goal_reminder_enabled",
  time: "@englistep_reminder_time",
} as const;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Senkronizasyon işlemlerinin üst üste binmesini önler.
let syncQueue: Promise<void> = Promise.resolve();

function queueSync(task: () => Promise<void>): Promise<void> {
  const next = syncQueue.then(task, task);

  syncQueue = next.catch((error) => {
    console.error("Bildirim kuyruğu hatası:", error);
  });

  return next;
}

// Android bildirim kanalını hazırlar ve bildirim izni ister.
export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(
      DAILY_REMINDER_CHANNEL,
      {
        name: "EngliStep Hatırlatıcıları",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
      }
    );
  }

  const currentPermission = await Notifications.getPermissionsAsync();

  if (currentPermission.granted) {
    return true;
  }

  const requestedPermission =
    await Notifications.requestPermissionsAsync();

  return requestedPermission.granted;
}

// Mevcut bildirim iznini kontrol eder, yeni izin penceresi açmaz.
export async function hasNotificationPermission(): Promise<boolean> {
  const permission = await Notifications.getPermissionsAsync();
  return permission.granted;
}

// Android kesin alarm iznini ister.
export async function requestExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== "android") {
    return true;
  }

  const currentPermission =
    await Notifications.getExactAlarmPermissionsAsync();

  if (currentPermission.granted) {
    return true;
  }

  const requestedPermission =
    await Notifications.requestExactAlarmPermissionsAsync();

  return requestedPermission.granted;
}

// Mevcut kesin alarm iznini kontrol eder.
export async function hasExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== "android") {
    return true;
  }

  const permission =
    await Notifications.getExactAlarmPermissionsAsync();

  return permission.granted;
}

function isValidTime(hour: number, minute: number): boolean {
  return (
    Number.isInteger(hour) &&
    Number.isInteger(minute) &&
    hour >= 0 &&
    hour <= 23 &&
    minute >= 0 &&
    minute <= 59
  );
}

function getTimeParts(
  value: string | null
): { hour: number; minute: number } | null {
  const match = (value ?? "09:00").match(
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

async function cancelNotificationType(type: string): Promise<void> {
  const scheduled =
    await Notifications.getAllScheduledNotificationsAsync();

  const matching = scheduled.filter(
    (notification) => notification.content.data?.type === type
  );

  await Promise.all(
    matching.map((notification) =>
      Notifications.cancelScheduledNotificationAsync(
        notification.identifier
      )
    )
  );
}

// EngliStep tarafından yönetilen tüm planlanmış bildirimleri temizler.
async function cancelAllManagedScheduledNotifications(): Promise<void> {
  for (const type of MANAGED_NOTIFICATION_TYPES) {
    await cancelNotificationType(type);
  }
}

// EngliStep tarafından daha önce gösterilmiş bildirimleri temizler.
async function dismissManagedPresentedNotifications(): Promise<void> {
  const presented =
    await Notifications.getPresentedNotificationsAsync();

  const matching = presented.filter((notification) =>
    MANAGED_NOTIFICATION_TYPES.includes(
      String(notification.request.content.data?.type)
    )
  );

  await Promise.all(
    matching.map((notification) =>
      Notifications.dismissNotificationAsync(
        notification.request.identifier
      )
    )
  );
}

async function getDueVocabularyCountForNotification(): Promise<number> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  const result = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count
     FROM vocabulary
     WHERE next_review_at IS NULL
        OR next_review_at <= ?`,
    [now]
  );

  return result?.count ?? 0;
}

async function scheduleDailyNotification(
  type: string,
  title: string,
  body: string,
  hour: number,
  minute: number
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      data: { type },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      ...(Platform.OS === "android"
        ? { channelId: DAILY_REMINDER_CHANNEL }
        : {}),
    },
  });
}

export async function scheduleDailyReminder(
  hour: number,
  minute: number
): Promise<boolean> {
  if (!isValidTime(hour, minute)) {
    throw new Error("Geçersiz hatırlatma saati.");
  }

  const hasPermission = await requestNotificationPermission();

  if (!hasPermission) {
    return false;
  }

  const hasExactPermission = await requestExactAlarmPermission();

  if (!hasExactPermission) {
    return false;
  }

  await cancelNotificationType(DAILY_REMINDER_TYPE);

  await scheduleDailyNotification(
    DAILY_REMINDER_TYPE,
    "EngliStep",
    "İngilizce çalışma zamanı! Bugünkü kelimelerini tekrar etmeyi unutma.",
    hour,
    minute
  );

  return true;
}

export async function cancelDailyReminder(): Promise<void> {
  await cancelNotificationType(DAILY_REMINDER_TYPE);
}

export async function isDailyReminderScheduled(): Promise<boolean> {
  const scheduled =
    await Notifications.getAllScheduledNotificationsAsync();

  return scheduled.some(
    (notification) =>
      notification.content.data?.type === DAILY_REMINDER_TYPE
  );
}

async function performSyncStudyNotifications(): Promise<void> {
  const [
    savedTime,
    dailyEnabled,
    vocabularyEnabled,
    goalEnabled,
  ] = await Promise.all([
    AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEYS.time),
    AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEYS.dailyEnabled),
    AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEYS.vocabularyEnabled),
    AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEYS.goalEnabled),
  ]);

  const time = getTimeParts(savedTime);

  if (!time) {
    console.warn("Kayıtlı bildirim saati geçersiz.");
    await cancelAllManagedScheduledNotifications();
    return;
  }

  const anyEnabled =
    dailyEnabled === "true" ||
    vocabularyEnabled === "true" ||
    goalEnabled === "true";

  // Önce eski planlamaları ve gösterilmiş bildirimleri temizle.
  await cancelAllManagedScheduledNotifications();
  await dismissManagedPresentedNotifications();

  if (!anyEnabled) {
    return;
  }

  // Otomatik senkronizasyonda izin penceresi açılmaz.
  const notificationPermission = await hasNotificationPermission();
  const exactAlarmPermission = await hasExactAlarmPermission();

  if (!notificationPermission || !exactAlarmPermission) {
    console.warn(
      "Bildirimler planlanmadı: Gerekli izinler verilmemiş."
    );
    return;
  }

  const { hour, minute } = time;

  if (dailyEnabled === "true") {
    await scheduleDailyNotification(
      DAILY_REMINDER_TYPE,
      "EngliStep",
      "İngilizce çalışma zamanı! Bugünkü öğrenme hedeflerine göz at.",
      hour,
      minute
    );
  }

  if (vocabularyEnabled === "true") {
    const dueCount =
      await getDueVocabularyCountForNotification();

    if (dueCount > 0) {
      await scheduleDailyNotification(
        VOCABULARY_REMINDER_TYPE,
        "Kelime tekrar zamanı",
        `Tekrar edilmeyi bekleyen ${dueCount} kelimen var. Haydi bilgilerini pekiştir!`,
        hour,
        minute
      );
    }
  }

  if (goalEnabled === "true") {
    const progress = await getStudyGoalProgress();

    const hasIncompleteGoal =
      progress.dailyReviews.remaining > 0 ||
      progress.dailyDuration.remaining > 0;

    if (hasIncompleteGoal) {
      await scheduleDailyNotification(
        GOAL_REMINDER_TYPE,
        "Günlük hedefini unutma",
        "Bugünkü çalışma hedeflerinden henüz tamamlamadıkların var. Biraz daha çalışmaya ne dersin!",
        hour,
        minute
      );
    }
  }

  const scheduled =
    await Notifications.getAllScheduledNotificationsAsync();

  const managedCount = scheduled.filter((notification) =>
    MANAGED_NOTIFICATION_TYPES.includes(
      String(notification.content.data?.type)
    )
  ).length;

  console.log(
    `EngliStep bildirim senkronizasyonu tamamlandı. Planlanan bildirim: ${managedCount}`
  );
}

export function syncStudyNotifications(): Promise<void> {
  return queueSync(performSyncStudyNotifications);
}

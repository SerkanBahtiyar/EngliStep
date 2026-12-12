
import { seedDefaultCategories } from "../repositories/category.repository";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  View,
} from "react-native";
import { initializeDatabase } from "../database/database";
import { COLORS } from "../constants/colors";
import { syncStudyNotifications } from "../lib/notifications";

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let previousState = AppState.currentState;
    let lastCheckedDate = new Date().toDateString();

    const refreshNotifications = () => {
      lastCheckedDate = new Date().toDateString();

      syncStudyNotifications().catch((error) => {
        console.error("Bildirimler güncellenemedi:", error);
      });
    };

    const subscription = AppState.addEventListener(
      "change",
      (nextState) => {
        const returnedToForeground =
          previousState !== "active" && nextState === "active";

        previousState = nextState;

        if (returnedToForeground) {
          refreshNotifications();
        }
      }
    );

    const dateCheckInterval = setInterval(() => {
      const currentDate = new Date().toDateString();

      if (currentDate !== lastCheckedDate) {
        refreshNotifications();
      }
    }, 60 * 1000);

    async function prepareApp() {
      try {
        await initializeDatabase();
        await seedDefaultCategories();
        await syncStudyNotifications();
        lastCheckedDate = new Date().toDateString();
        setIsReady(true);
      } catch (error) {
        console.error("Uygulama başlatılamadı:", error);
      }
    }

    prepareApp();

    return () => {
      subscription.remove();
      clearInterval(dateCheckInterval);
    };
  }, []);

  if (!isReady) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: COLORS.background,
        }}
      >
        <ActivityIndicator size="large" color={COLORS.gold} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.background },
        }}
      >
        <Stack.Screen name="(main)" />
      </Stack>
    </>
  );
}

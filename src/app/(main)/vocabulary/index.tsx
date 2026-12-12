
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../../../constants/colors";
import { getAllVocabulary } from "../../../repositories/vocabulary.repository";
import type { Vocabulary } from "../../../types/vocabulary";

export default function VocabularyScreen() {
  const router = useRouter();

  const [words, setWords] = useState<Vocabulary[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadWords = useCallback(async () => {
    try {
      setLoading(true);
      const result = await getAllVocabulary();
      setWords(result);
    } catch (error) {
      console.error("Kelimeler yüklenemedi:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadWords();
    }, [loadWords])
  );

  const filteredWords = words.filter((item) => {
    const query = search.toLocaleLowerCase("tr");
    return (
      item.word.toLocaleLowerCase("tr").includes(query) ||
      item.meaning.toLocaleLowerCase("tr").includes(query)
    );
  });

  const learningCount = words.filter(
    (word) => word.status === "learning"
  ).length;

  const reviewingCount = words.filter(
    (word) => word.status === "reviewing"
  ).length;

  const masteredCount = words.filter(
    (word) => word.status === "mastered"
  ).length;

  const renderWord = ({ item }: { item: Vocabulary }) => {
    const statusConfig = {
      learning: {
        label: "Öğreniliyor",
        color: "#B98232",
        backgroundColor: "#FDF2DF",
      },
      reviewing: {
        label: "Tekrar Ediliyor",
        color: "#4779A8",
        backgroundColor: "#EAF2FA",
      },
      mastered: {
        label: "Öğrenildi",
        color: "#398568",
        backgroundColor: "#E8F5EE",
      },
    }[item.status];

    return (
      <Pressable
        style={styles.wordCard}
        onPress={() =>
          router.push({
            pathname: "/(main)/vocabulary/[id]",
            params: { id: item.id },
          })
        }
      >
        <View style={styles.wordInfo}>
          <Text style={styles.word}>{item.word}</Text>

          <Text style={styles.meaning}>{item.meaning}</Text>

          {item.pronunciation ? (
            <Text style={styles.pronunciation}>
              /{item.pronunciation}/
            </Text>
          ) : null}
        </View>

        <View style={styles.rightInfo}>
          <View style={styles.rightTop}>
            <Text style={styles.level}>{item.level}</Text>
            <Text style={styles.arrow}>›</Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: statusConfig.backgroundColor },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: statusConfig.color },
              ]}
            >
              {statusConfig.label}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>ENGLISH VOCABULARY</Text>
          <Text style={styles.title}>Kelime Defterim</Text>
          <Text style={styles.subtitle}>
            Öğrendiğin kelimeleri keşfet ve geliştir.
          </Text>
        </View>

        <Pressable
          style={styles.addButton}
          onPress={() => router.push("/(main)/vocabulary/add")}
        >
          <Text style={styles.addButtonText}>+</Text>
        </Pressable>
      </View>

      <View style={styles.statsCard}>
        <View style={styles.statItem}>
          <Text style={styles.statsLabel}>Toplam</Text>
          <Text style={styles.statsNumber}>{words.length}</Text>
        </View>

        <View style={styles.statsDivider} />

        <View style={styles.statItem}>
          <Text style={styles.statsLabel}>Öğreniliyor</Text>
          <Text style={styles.statsNumber}>{learningCount}</Text>
        </View>

        <View style={styles.statsDivider} />

        <View style={styles.statItem}>
          <Text style={styles.statsLabel}>Tekrar</Text>
          <Text style={styles.statsNumber}>{reviewingCount}</Text>
        </View>

        <View style={styles.statsDivider} />

        <View style={styles.statItem}>
          <Text style={styles.statsLabel}>Öğrenildi</Text>
          <Text style={styles.statsNumber}>{masteredCount}</Text>
        </View>
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder="Kelime veya anlam ara..."
        placeholderTextColor={COLORS.textSecondary}
        value={search}
        onChangeText={setSearch}
      />

      {loading ? (
        <ActivityIndicator
          size="large"
          color={COLORS.gold}
          style={styles.loader}
        />
      ) : (
        <FlatList
          data={filteredWords}
          keyExtractor={(item) => item.id}
          renderItem={renderWord}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>✦</Text>
              <Text style={styles.emptyTitle}>
                {search ? "Kelime bulunamadı" : "Henüz kelime eklemedin"}
              </Text>
              <Text style={styles.emptyText}>
                {search
                  ? "Farklı bir kelime veya anlam aramayı dene."
                  : "İlk kelimeni ekleyerek İngilizce yolculuğuna başla."}
              </Text>
              {!search && (
                <Pressable
                  style={styles.emptyButton}
                  onPress={() => router.push("/(main)/vocabulary/add")}
                >
                  <Text style={styles.emptyButtonText}>
                    İlk kelimemi ekle
                  </Text>
                </Pressable>
              )}
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 16,
    paddingBottom: 22,
  },
  eyebrow: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 7,
  },
  title: {
    color: COLORS.navy,
    fontSize: 28,
    fontWeight: "800",
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 6,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.navy,
    justifyContent: "center",
    alignItems: "center",
  },
  addButtonText: {
    color: COLORS.goldLight,
    fontSize: 30,
    fontWeight: "400",
    marginTop: -3,
  },
  statsCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 18,
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    marginBottom: 20,
  },
  statItem: {
    width: "25%",
    flexGrow: 0,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  statsLabel: {
    color: "#B8C2D0",
    fontSize: 8,
    marginBottom: 8,
    textAlign: "center",
    includeFontPadding: false,
  },
  statsNumber: {
    color: COLORS.goldLight,
    fontSize: 23,
    fontWeight: "800",
  },
  statsDivider: {
    width: 1,
    height: 36,
    backgroundColor: "#FFFFFF25",
  },
  searchInput: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 15,
    color: COLORS.text,
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  list: {
    paddingBottom: 30,
    flexGrow: 1,
  },
  wordCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 17,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  wordInfo: {
    flex: 1,
    paddingRight: 8,
  },
  word: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "800",
  },
  meaning: {
    color: COLORS.text,
    fontSize: 13,
    marginTop: 5,
  },
  pronunciation: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 5,
  },
  rightInfo: {
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 9,
  },
  rightTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  level: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: "800",
    backgroundColor: "#C5A46D18",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    alignItems: "center",
  },
  statusText: {
    fontSize: 9,
    fontWeight: "700",
  },
  arrow: {
    color: COLORS.textSecondary,
    fontSize: 25,
  },
  loader: {
    marginTop: 50,
  },
  empty: {
    alignItems: "center",
    paddingTop: 65,
    paddingHorizontal: 25,
  },
  emptyIcon: {
    color: COLORS.gold,
    fontSize: 42,
    marginBottom: 14,
  },
  emptyTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "800",
    textAlign: "center",
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 9,
  },
  emptyButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 13,
    marginTop: 20,
  },
  emptyButtonText: {
    color: COLORS.goldLight,
    fontSize: 12,
    fontWeight: "700",
  },
});


import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { COLORS } from "../../../constants/colors";
import {
  deleteVocabulary,
  getVocabularyById,
  getWordExamples,
} from "../../../repositories/vocabulary.repository";
import type { Vocabulary, WordExample } from "../../../types/vocabulary";

export default function VocabularyDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [word, setWord] = useState<Vocabulary | null>(null);
  const [examples, setExamples] = useState<WordExample[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const [wordData, exampleData] = await Promise.all([
        getVocabularyById(id),
        getWordExamples(id),
      ]);

      setWord(wordData);
      setExamples(exampleData);
    } catch (error) {
      console.error("Kelime detayları yüklenemedi:", error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleDelete = () => {
    Alert.alert(
      "Kelimeyi sil",
      `"${word?.word}" kelimesini silmek istediğine emin misin?`,
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "Sil",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteVocabulary(id);
              router.back();
            } catch (error) {
              console.error("Kelime silinemedi:", error);
              Alert.alert("Hata", "Kelime silinirken bir sorun oluştu.");
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.gold} />
      </SafeAreaView>
    );
  }

  if (!word) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.notFound}>Kelime bulunamadı.</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backLink}>Geri dön</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const statusLabel =
    word.status === "mastered"
      ? "Öğrenildi"
      : word.status === "reviewing"
        ? "Tekrar ediliyor"
        : "Öğreniliyor";

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <Text style={styles.headerTitle}>Kelime Detayı</Text>
         
         <Pressable
  style={styles.editButton}
  onPress={() =>
    router.push({
      pathname: "/(main)/vocabulary/edit",
      params: { id: word.id },
    })
  }
>
  <Text style={styles.editText}>Düzenle</Text>
</Pressable>

        <Pressable style={styles.deleteButton} onPress={handleDelete}>
          <Text style={styles.deleteText}>Sil</Text>
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <Text style={styles.level}>{word.level}</Text>
            <Text style={styles.status}>{statusLabel}</Text>
          </View>

          <Text style={styles.word}>{word.word}</Text>

          {word.pronunciation ? (
            <Text style={styles.pronunciation}>/{word.pronunciation}/</Text>
          ) : null}

          <Text style={styles.meaning}>{word.meaning}</Text>

          {word.word_type ? (
            <Text style={styles.wordType}>{word.word_type}</Text>
          ) : null}
        </View>

        {word.definition ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>İngilizce tanım</Text>
            <Text style={styles.bodyText}>{word.definition}</Text>
          </View>
        ) : null}

        {word.synonyms.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Eş anlamlı kelimeler</Text>
            <View style={styles.chipWrap}>
              {word.synonyms.map((item, index) => (
                <View key={`${item}-${index}`} style={styles.chip}>
                  <Text style={styles.chipText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {word.antonyms.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Zıt anlamlı kelimeler</Text>
            <View style={styles.chipWrap}>
              {word.antonyms.map((item, index) => (
                <View
                  key={`${item}-${index}`}
                  style={[styles.chip, styles.antonymChip]}
                >
                  <Text style={styles.chipText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {examples.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Örnek cümleler</Text>

            {examples.map((example, index) => (
              <View key={example.id} style={styles.exampleCard}>
                <Text style={styles.exampleNumber}>
                  ÖRNEK {index + 1}
                </Text>
                <Text style={styles.exampleSentence}>
                  {example.sentence}
                </Text>
                {example.translation ? (
                  <Text style={styles.exampleTranslation}>
                    {example.translation}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        {word.notes ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Kişisel notlar</Text>
            <View style={styles.notesCard}>
              <Text style={styles.bodyText}>{word.notes}</Text>
            </View>
          </View>
        ) : null}

        <View style={styles.dateCard}>
          <Text style={styles.dateLabel}>Eklenme tarihi</Text>
          <Text style={styles.dateValue}>
            {new Date(word.created_at).toLocaleDateString("tr-TR")}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 40,
    height: 40,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  backText: {
    color: COLORS.navy,
    fontSize: 29,
    marginTop: -4,
  },
  headerTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "800",
  },
  deleteButton: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: "#D66C6C15",
  },
  deleteText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: "700",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  heroCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 22,
    padding: 24,
    marginBottom: 22,
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 25,
  },
  level: {
    color: COLORS.navy,
    backgroundColor: COLORS.goldLight,
    overflow: "hidden",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    fontSize: 11,
    fontWeight: "800",
  },
  status: {
    color: "#D8DFE8",
    fontSize: 11,
  },
  word: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "800",
  },
  pronunciation: {
    color: COLORS.goldLight,
    fontSize: 13,
    marginTop: 8,
  },
  meaning: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "600",
    marginTop: 18,
  },
  wordType: {
    color: "#B8C2D0",
    fontSize: 11,
    marginTop: 10,
  },
  section: {
    marginBottom: 23,
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 12,
  },
  bodyText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 22,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    backgroundColor: "#7A8D7018",
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  antonymChip: {
    backgroundColor: "#D66C6C15",
  },
  chipText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "600",
  },
  exampleCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 15,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  exampleNumber: {
    color: COLORS.gold,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 10,
  },
  exampleSentence: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 21,
  },
  exampleTranslation: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 8,
    lineHeight: 19,
  },
  notesCard: {
    backgroundColor: COLORS.surfaceSecondary,
    borderRadius: 14,
    padding: 16,
  },
  dateCard: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 17,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  dateLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  dateValue: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: "700",
  },
  notFound: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 15,
  },
  backLink: {
    color: COLORS.gold,
    fontWeight: "700",
  },
  editButton: {
  paddingHorizontal: 12,
  paddingVertical: 9,
  borderRadius: 9,
  backgroundColor: "#C5A46D20",
},
editText: {
  color: COLORS.navy,
  fontSize: 12,
  fontWeight: "700",
},
});

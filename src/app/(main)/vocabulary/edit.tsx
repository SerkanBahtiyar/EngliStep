
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { COLORS } from "../../../constants/colors";
import {
  getVocabularyById,
  updateVocabulary,
} from "../../../repositories/vocabulary.repository";
import { getAllCategories } from "../../../repositories/category.repository";
import type {
  VocabularyCategory,
  WordLevel,
} from "../../../types/vocabulary";

const LEVELS: WordLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

const WORD_TYPES = [
  "İsim (Noun)",
  "Fiil (Verb)",
  "Sıfat (Adjective)",
  "Zarf (Adverb)",
  "Edat (Preposition)",
  "Bağlaç (Conjunction)",
  "Zamir (Pronoun)",
  "Diğer",
];

export default function EditVocabularyScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [word, setWord] = useState("");
  const [meaning, setMeaning] = useState("");
  const [definition, setDefinition] = useState("");
  const [pronunciation, setPronunciation] = useState("");
  const [wordType, setWordType] = useState("İsim (Noun)");
  const [level, setLevel] = useState<WordLevel>("A1");
  const [synonyms, setSynonyms] = useState("");
  const [antonyms, setAntonyms] = useState("");
  const [notes, setNotes] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [categories, setCategories] = useState<VocabularyCategory[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [data, categoryData] = await Promise.all([
          getVocabularyById(id),
          getAllCategories(),
        ]);

        setCategories(categoryData);

        if (!data) {
          Alert.alert("Hata", "Kelime bulunamadı.", [
            { text: "Tamam", onPress: () => router.back() },
          ]);
          return;
        }

        setWord(data.word);
        setMeaning(data.meaning);
        setDefinition(data.definition ?? "");
        setPronunciation(data.pronunciation ?? "");
        setWordType(data.word_type ?? "Diğer");
        setLevel(data.level);
        setSynonyms(data.synonyms.join(", "));
        setAntonyms(data.antonyms.join(", "));
        setNotes(data.notes ?? "");
        setCategoryId(data.category_id);
      } catch (error) {
        console.error("Kelime yüklenemedi:", error);
        Alert.alert("Hata", "Kelime bilgileri yüklenemedi.");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [id, router]);

  const saveChanges = async () => {
    if (!word.trim() || !meaning.trim()) {
      Alert.alert("Eksik bilgi", "Kelime ve Türkçe anlam zorunludur.");
      return;
    }

    try {
      setSaving(true);

      await updateVocabulary(id, {
        word: word.trim(),
        meaning: meaning.trim(),
        definition: definition.trim(),
        pronunciation: pronunciation.trim(),
        word_type: wordType,
        level,
        synonyms: synonyms.split(",").map((item) => item.trim()).filter(Boolean),
        antonyms: antonyms.split(",").map((item) => item.trim()).filter(Boolean),
        notes: notes.trim(),
        category_id: categoryId,
      });

      Alert.alert("Başarılı", "Kelime bilgileri güncellendi.", [
        { text: "Tamam", onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error("Kelime güncellenemedi:", error);
      Alert.alert("Hata", "Değişiklikler kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.gold} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View>
          <Text style={styles.headerTitle}>Kelimeyi Düzenle</Text>
          <Text style={styles.headerSubtitle}>Bilgilerini güncelle</Text>
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.sectionTitle}>Temel bilgiler</Text>

        <Text style={styles.label}>İngilizce kelime *</Text>
        <TextInput style={styles.input} value={word} onChangeText={setWord} />

        <Text style={styles.label}>Türkçe anlamı *</Text>
        <TextInput style={styles.input} value={meaning} onChangeText={setMeaning} />

        <Text style={styles.label}>İngilizce tanım</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={definition}
          onChangeText={setDefinition}
          multiline
        />

        <Text style={styles.label}>Telaffuz</Text>
        <TextInput
          style={styles.input}
          value={pronunciation}
          onChangeText={setPronunciation}
        />

        <Text style={styles.label}>Kelime türü</Text>
        <View style={styles.optionWrap}>
          {WORD_TYPES.map((type) => (
            <Pressable
              key={type}
              onPress={() => setWordType(type)}
              style={[styles.option, wordType === type && styles.selectedOption]}
            >
              <Text style={[styles.optionText, wordType === type && styles.selectedOptionText]}>
                {type}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>İngilizce seviyesi</Text>
        <View style={styles.levelRow}>
          {LEVELS.map((item) => (
            <Pressable
              key={item}
              onPress={() => setLevel(item)}
              style={[styles.levelButton, level === item && styles.selectedLevel]}
            >
              <Text style={[styles.levelText, level === item && styles.selectedLevelText]}>
                {item}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Kategori</Text>
        <View style={styles.optionWrap}>
          <Pressable
            onPress={() => setCategoryId(null)}
            style={[styles.option, categoryId === null && styles.selectedOption]}
          >
            <Text style={[styles.optionText, categoryId === null && styles.selectedOptionText]}>
              Kategorisiz
            </Text>
          </Pressable>

          {categories.map((category) => (
            <Pressable
              key={category.id}
              onPress={() => setCategoryId(category.id)}
              style={[
                styles.option,
                categoryId === category.id && styles.selectedOption,
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  categoryId === category.id && styles.selectedOptionText,
                ]}
              >
                {category.name}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Kelime ilişkileri</Text>

        <Text style={styles.label}>Eş anlamlı kelimeler</Text>
        <TextInput
          style={styles.input}
          value={synonyms}
          onChangeText={setSynonyms}
          placeholder="Virgülle ayır"
          placeholderTextColor={COLORS.textSecondary}
        />

        <Text style={styles.label}>Zıt anlamlı kelimeler</Text>
        <TextInput
          style={styles.input}
          value={antonyms}
          onChangeText={setAntonyms}
          placeholder="Virgülle ayır"
          placeholderTextColor={COLORS.textSecondary}
        />

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Kişisel notlar</Text>
        <TextInput
          style={[styles.input, styles.notesInput]}
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="Notlarını buraya yaz..."
          placeholderTextColor={COLORS.textSecondary}
        />

        <Pressable
          style={[styles.saveButton, saving && styles.disabledButton]}
          onPress={saveChanges}
          disabled={saving}
        >
          <Text style={styles.saveButtonText}>
            {saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
          </Text>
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
  center: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    color: COLORS.navy,
    fontSize: 30,
    marginTop: -4,
  },
  headerTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "800",
  },
  headerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 3,
  },
  content: {
    padding: 20,
    paddingBottom: 45,
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 15,
  },
  label: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 15,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: COLORS.text,
    fontSize: 13,
  },
  multiline: {
    minHeight: 85,
    textAlignVertical: "top",
  },
  optionWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  option: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  selectedOption: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  optionText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: "600",
  },
  selectedOptionText: {
    color: COLORS.goldLight,
  },
  levelRow: {
    flexDirection: "row",
    gap: 8,
  },
  levelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  selectedLevel: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  levelText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  selectedLevelText: {
    color: COLORS.goldLight,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 25,
  },
  notesInput: {
    minHeight: 110,
    textAlignVertical: "top",
  },
  saveButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 14,
    padding: 17,
    alignItems: "center",
    marginTop: 25,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: COLORS.goldLight,
    fontSize: 14,
    fontWeight: "800",
  },
});

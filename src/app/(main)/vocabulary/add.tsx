
import { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { COLORS } from "../../../constants/colors";
import { addVocabulary } from "../../../repositories/vocabulary.repository";
import { getAllCategories } from "../../../repositories/category.repository";
import type { VocabularyCategory, WordLevel } from "../../../types/vocabulary";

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

type ExampleInput = {
  sentence: string;
  translation: string;
};

export default function AddVocabularyScreen() {
  const router = useRouter();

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
  const [examples, setExamples] = useState<ExampleInput[]>([
    { sentence: "", translation: "" },
  ]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAllCategories()
      .then(setCategories)
      .catch((error) => console.error("Kategoriler yüklenemedi:", error));
  }, []);

  const updateExample = (
    index: number,
    field: keyof ExampleInput,
    value: string
  ) => {
    setExamples((current) =>
      current.map((example, i) =>
        i === index ? { ...example, [field]: value } : example
      )
    );
  };

  const saveWord = async () => {
    if (!word.trim() || !meaning.trim()) {
      Alert.alert("Eksik bilgi", "İngilizce kelime ve Türkçe anlam zorunludur.");
      return;
    }

    try {
      setSaving(true);

      await addVocabulary({
        word: word.trim(),
        meaning: meaning.trim(),
        definition: definition.trim() || undefined,
        pronunciation: pronunciation.trim() || undefined,
        word_type: wordType,
        level,
        synonyms: synonyms
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        antonyms: antonyms
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        notes: notes.trim() || undefined,
        category_id: categoryId,
        examples: examples
          .filter((example) => example.sentence.trim())
          .map((example) => ({
            sentence: example.sentence.trim(),
            translation: example.translation.trim() || undefined,
          })),
      });

      Alert.alert("Başarılı", "Kelimen kelime defterine eklendi.", [
        {
          text: "Tamam",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Kelime kaydedilemedi:", error);
      Alert.alert("Hata", "Kelime kaydedilirken bir sorun oluştu.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Yeni Kelime</Text>
            <Text style={styles.headerSubtitle}>Kelime defterine ekle</Text>
          </View>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <Text style={styles.sectionTitle}>Temel bilgiler</Text>

          <Text style={styles.label}>İngilizce kelime *</Text>
          <TextInput
            style={styles.input}
            placeholder="Örn. Beautiful"
            placeholderTextColor={COLORS.textSecondary}
            value={word}
            onChangeText={setWord}
            autoCapitalize="none"
          />

          <Text style={styles.label}>Türkçe anlamı *</Text>
          <TextInput
            style={styles.input}
            placeholder="Örn. Güzel"
            placeholderTextColor={COLORS.textSecondary}
            value={meaning}
            onChangeText={setMeaning}
          />

          <Text style={styles.label}>İngilizce tanım</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Kelimenin İngilizce açıklaması..."
            placeholderTextColor={COLORS.textSecondary}
            value={definition}
            onChangeText={setDefinition}
            multiline
          />

          <Text style={styles.label}>Telaffuz (IPA veya fonetik)</Text>
          <TextInput
            style={styles.input}
            placeholder="Örn. ˈbjuːtɪfəl"
            placeholderTextColor={COLORS.textSecondary}
            value={pronunciation}
            onChangeText={setPronunciation}
          />

          <Text style={styles.label}>Kelime türü</Text>
          <View style={styles.optionWrap}>
            {WORD_TYPES.map((type) => (
              <Pressable
                key={type}
                onPress={() => setWordType(type)}
                style={[
                  styles.option,
                  wordType === type && styles.selectedOption,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    wordType === type && styles.selectedOptionText,
                  ]}
                >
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
                style={[
                  styles.levelButton,
                  level === item && styles.selectedLevel,
                ]}
              >
                <Text
                  style={[
                    styles.levelText,
                    level === item && styles.selectedLevelText,
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Kategori</Text>
          <View style={styles.optionWrap}>
            <Pressable
              onPress={() => setCategoryId(null)}
              style={[
                styles.option,
                categoryId === null && styles.selectedOption,
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  categoryId === null && styles.selectedOptionText,
                ]}
              >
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
            placeholder="Örn. pretty, attractive, lovely"
            placeholderTextColor={COLORS.textSecondary}
            value={synonyms}
            onChangeText={setSynonyms}
          />
          <Text style={styles.helper}>Birden fazla kelimeyi virgülle ayır.</Text>

          <Text style={styles.label}>Zıt anlamlı kelimeler</Text>
          <TextInput
            style={styles.input}
            placeholder="Örn. ugly"
            placeholderTextColor={COLORS.textSecondary}
            value={antonyms}
            onChangeText={setAntonyms}
          />

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Örnek cümleler</Text>

          {examples.map((example, index) => (
            <View key={index} style={styles.exampleCard}>
              <View style={styles.exampleHeader}>
                <Text style={styles.exampleTitle}>
                  Örnek {index + 1}
                </Text>
                {examples.length > 1 && (
                  <Pressable
                    onPress={() =>
                      setExamples((current) =>
                        current.filter((_, i) => i !== index)
                      )
                    }
                  >
                    <Text style={styles.removeText}>Kaldır</Text>
                  </Pressable>
                )}
              </View>

              <TextInput
                style={[styles.input, styles.multiline]}
                placeholder="İngilizce örnek cümle..."
                placeholderTextColor={COLORS.textSecondary}
                value={example.sentence}
                onChangeText={(value) =>
                  updateExample(index, "sentence", value)
                }
                multiline
              />

              <TextInput
                style={styles.input}
                placeholder="Türkçe çevirisi..."
                placeholderTextColor={COLORS.textSecondary}
                value={example.translation}
                onChangeText={(value) =>
                  updateExample(index, "translation", value)
                }
              />
            </View>
          ))}

          <Pressable
            style={styles.addExampleButton}
            onPress={() =>
              setExamples((current) => [
                ...current,
                { sentence: "", translation: "" },
              ])
            }
          >
            <Text style={styles.addExampleText}>+ Örnek cümle ekle</Text>
          </Pressable>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Kişisel notlar</Text>
          <TextInput
            style={[styles.input, styles.notesInput]}
            placeholder="Bu kelimeyle ilgili hatırlamak istediklerin..."
            placeholderTextColor={COLORS.textSecondary}
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          <Pressable
            style={[styles.saveButton, saving && styles.disabledButton]}
            onPress={saveWord}
            disabled={saving}
          >
            <Text style={styles.saveButtonText}>
              {saving ? "Kaydediliyor..." : "Kelimeyi Kaydet"}
            </Text>
          </Pressable>

          <Text style={styles.footerText}>
            * işaretli alanların doldurulması zorunludur.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboard: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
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
  headerContent: {
    marginLeft: 14,
  },
  headerTitle: {
    color: COLORS.navy,
    fontSize: 18,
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
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 16,
  },
  label: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
    marginTop: 15,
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
  helper: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 6,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 25,
  },
  exampleCard: {
    backgroundColor: COLORS.surfaceSecondary,
    borderRadius: 14,
    padding: 13,
    marginBottom: 12,
    gap: 10,
  },
  exampleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  exampleTitle: {
    color: COLORS.navy,
    fontWeight: "800",
    fontSize: 12,
  },
  removeText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: "700",
  },
  addExampleButton: {
    borderWidth: 1,
    borderColor: COLORS.gold,
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
  },
  addExampleText: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: "700",
  },
  notesInput: {
    minHeight: 100,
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
  footerText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    textAlign: "center",
    marginTop: 12,
  },
});

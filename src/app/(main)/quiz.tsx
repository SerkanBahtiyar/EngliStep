
import { useEffect, useRef, useState } from "react";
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
import { useLocalSearchParams, useRouter } from "expo-router";

import { COLORS } from "../../constants/colors";
import {
  generateQuizQuestions,
  generateWrongQuizQuestions,
  type QuizDirection,
  type QuizQuestion,
} from "../../repositories/quiz.repository";
import { saveQuizResult } from "../../repositories/quiz-history.repository";

type QuizAnswer = {
  question: QuizQuestion;
  selectedAnswer: string;
  isCorrect: boolean;
};

const QUESTION_COUNTS = [10, 20, 50];

const DIRECTIONS: {
  value: QuizDirection;
  label: string;
  description: string;
}[] = [
  {
    value: "en-to-tr",
    label: "İngilizce → Türkçe",
    description: "İngilizce kelimenin anlamını bul.",
  },
  {
    value: "tr-to-en",
    label: "Türkçe → İngilizce",
    description: "Türkçe anlamın İngilizcesini bul.",
  },
  {
    value: "mixed",
    label: "Karışık",
    description: "İki yönde de sorular çöz.",
  },
];

export default function QuizScreen() {
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();

  const [questionCount, setQuestionCount] = useState(10);
  const [direction, setDirection] =
    useState<QuizDirection>("mixed");

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isSavingResult, setIsSavingResult] = useState(false);
  const [isResultSaved, setIsResultSaved] = useState(false);

  const quizStartedAt = useRef<number | null>(null);
  const hasSavedResult = useRef(false);
  const isSavingRef = useRef(false);
  const isSubmittingRef = useRef(false);
  const wrongQuizStartedRef = useRef(false);

  const currentQuestion = questions[currentIndex];

  const correctCount = answers.filter(
    (answer) => answer.isCorrect
  ).length;

  const wrongAnswers = answers.filter(
    (answer) => !answer.isCorrect
  );

  const percentage =
    answers.length > 0
      ? Math.round((correctCount / answers.length) * 100)
      : 0;

  async function persistQuizResult(
    completedAnswers: QuizAnswer[]
  ) {
    if (hasSavedResult.current || isSavingRef.current) {
      return;
    }

    isSavingRef.current = true;
    setIsSavingResult(true);

    try {
      const durationSeconds =
        quizStartedAt.current === null
          ? 0
          : Math.floor(
              (Date.now() - quizStartedAt.current) / 1000
            );

      await saveQuizResult({
        direction,
        totalQuestions: completedAnswers.length,
        correctAnswers: completedAnswers.filter(
          (answer) => answer.isCorrect
        ).length,
        durationSeconds,
        answers: completedAnswers.map((answer) => {
          const question = answer.question;

          const word =
            question.direction === "en-to-tr"
              ? question.question
              : question.correctAnswer;

          const meaning =
            question.direction === "en-to-tr"
              ? question.correctAnswer
              : question.question;

          return {
            vocabularyId: question.vocabularyId,
            word,
            meaning,
            question: question.question,
            selectedAnswer: answer.selectedAnswer,
            correctAnswer: question.correctAnswer,
            direction: question.direction,
          };
        }),
      });

      hasSavedResult.current = true;
      setIsResultSaved(true);
    } catch (error) {
      console.error("Test sonucu kaydedilemedi:", error);

      Alert.alert(
        "Kayıt yapılamadı",
        "Test sonucunu veritabanına kaydedemedik. Sonuç ekranındaki tekrar dene seçeneğini kullanabilirsin."
      );
    } finally {
      isSavingRef.current = false;
      setIsSavingResult(false);
    }
  }

  async function startQuiz() {
    try {
      setIsLoading(true);

      const generatedQuestions = await generateQuizQuestions(
        questionCount,
        direction
      );

      if (generatedQuestions.length === 0) {
        Alert.alert(
          "Yeterli kelime yok",
          "Test oluşturmak için kelime defterine kelime eklemelisin."
        );
        return;
      }

      setQuestions(generatedQuestions);
      setAnswers([]);
      setCurrentIndex(0);
      setSelectedAnswer(null);
      setIsFinished(false);
      setIsResultSaved(false);

      hasSavedResult.current = false;
      isSavingRef.current = false;
      isSubmittingRef.current = false;
      quizStartedAt.current = Date.now();
    } catch (error) {
      Alert.alert(
        "Test oluşturulamadı",
        error instanceof Error
          ? error.message
          : "Bir sorun oluştu. Tekrar dene."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function startWrongQuiz() {
    if (wrongQuizStartedRef.current) {
      return;
    }

    wrongQuizStartedRef.current = true;

    try {
      setIsLoading(true);

      const generatedQuestions =
        await generateWrongQuizQuestions();

      if (generatedQuestions.length === 0) {
        Alert.alert(
          "Yanlış cevap bulunamadı",
          "Tekrar test oluşturmak için önce bir test çözmelisin.",
          [{ text: "Geri dön", onPress: () => router.back() }]
        );
        return;
      }

      setDirection("mixed");
      setQuestions(generatedQuestions);
      setAnswers([]);
      setCurrentIndex(0);
      setSelectedAnswer(null);
      setIsFinished(false);
      setIsResultSaved(false);

      hasSavedResult.current = false;
      isSavingRef.current = false;
      isSubmittingRef.current = false;
      quizStartedAt.current = Date.now();
    } catch (error) {
      Alert.alert(
        "Tekrar testi oluşturulamadı",
        error instanceof Error
          ? error.message
          : "Bir sorun oluştu. Tekrar dene.",
        [{ text: "Geri dön", onPress: () => router.back() }]
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (mode === "wrong") {
      startWrongQuiz();
    }
  }, [mode]);

  async function submitAnswer() {
    if (
      !currentQuestion ||
      selectedAnswer === null ||
      isSubmittingRef.current
    ) {
      return;
    }

    isSubmittingRef.current = true;

    try {
      const isCorrect =
        selectedAnswer === currentQuestion.correctAnswer;

      const newAnswer: QuizAnswer = {
        question: currentQuestion,
        selectedAnswer,
        isCorrect,
      };

      const completedAnswers = [...answers, newAnswer];

      setAnswers(completedAnswers);
      setSelectedAnswer(null);

      if (currentIndex + 1 >= questions.length) {
        setIsFinished(true);
        await persistQuizResult(completedAnswers);
      } else {
        setCurrentIndex((previous) => previous + 1);
      }
    } finally {
      isSubmittingRef.current = false;
    }
  }

  function resetQuiz() {
    setQuestions([]);
    setAnswers([]);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setIsFinished(false);
    setIsResultSaved(false);
    setIsSavingResult(false);

    quizStartedAt.current = null;
    hasSavedResult.current = false;
    isSavingRef.current = false;
    isSubmittingRef.current = false;
    wrongQuizStartedRef.current = false;
  }

  function handleBack() {
    if (questions.length > 0 && !isFinished) {
      Alert.alert(
        "Testten çıkılsın mı?",
        "Mevcut test ilerlemen kaybolacak.",
        [
          { text: "Devam et", style: "cancel" },
          {
            text: "Çık",
            style: "destructive",
            onPress: () => router.back(),
          },
        ]
      );
    } else {
      router.back();
    }
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom"]}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={handleBack}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>
              {mode === "wrong"
                ? "Yanlış Kelimeler Testi"
                : "Kelime Testleri"}
            </Text>
            <Text style={styles.headerSubtitle}>
              Kelime bilgini test et
            </Text>
          </View>
        </View>

        {isLoading && questions.length === 0 ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={COLORS.gold} />
            <Text style={styles.loadingText}>
              Test hazırlanıyor...
            </Text>
          </View>
        ) : questions.length === 0 ? (
          <View>
            <View style={styles.heroCard}>
              <Text style={styles.heroIcon}>✦</Text>
              <Text style={styles.heroTitle}>
                Bilgini ölç, gelişimini gör.
              </Text>
              <Text style={styles.heroDescription}>
                Kelime defterindeki kelimelerden kişisel bir test
                oluştur.
              </Text>
            </View>

            <Pressable
              style={styles.historyButton}
              onPress={() => router.push("/(main)/quiz-history")}
            >
              <Text style={styles.historyButtonText}>
                Test Geçmişimi Gör →
              </Text>
            </Pressable>

            <Pressable
              style={styles.historyButton}
              onPress={() =>
                router.push("/(main)/quiz-wrong-answers")
              }
            >
              <Text style={styles.historyButtonText}>
                Yanlış Cevaplarım →
              </Text>
            </Pressable>

            <Text style={styles.sectionTitle}>Soru sayısı</Text>

            <View style={styles.countRow}>
              {QUESTION_COUNTS.map((count) => (
                <Pressable
                  key={count}
                  style={[
                    styles.countButton,
                    questionCount === count &&
                      styles.countButtonActive,
                  ]}
                  onPress={() => setQuestionCount(count)}
                >
                  <Text
                    style={[
                      styles.countNumber,
                      questionCount === count &&
                        styles.countNumberActive,
                    ]}
                  >
                    {count}
                  </Text>
                  <Text
                    style={[
                      styles.countLabel,
                      questionCount === count &&
                        styles.countLabelActive,
                    ]}
                  >
                    Soru
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Test yönü</Text>

            {DIRECTIONS.map((item) => (
              <Pressable
                key={item.value}
                style={[
                  styles.directionCard,
                  direction === item.value &&
                    styles.directionCardActive,
                ]}
                onPress={() => setDirection(item.value)}
              >
                <View style={styles.directionContent}>
                  <Text style={styles.directionTitle}>
                    {item.label}
                  </Text>
                  <Text style={styles.directionDescription}>
                    {item.description}
                  </Text>
                </View>

                <View
                  style={[
                    styles.radio,
                    direction === item.value && styles.radioActive,
                  ]}
                >
                  {direction === item.value && (
                    <View style={styles.radioInner} />
                  )}
                </View>
              </Pressable>
            ))}

            <Pressable
              style={[
                styles.startButton,
                isLoading && styles.disabledButton,
              ]}
              onPress={startQuiz}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.startButtonText}>
                  Testi Başlat
                </Text>
              )}
            </Pressable>
          </View>
        ) : isFinished ? (
          <View>
            <View style={styles.resultCard}>
              <Text style={styles.resultEyebrow}>
                TEST TAMAMLANDI
              </Text>
              <Text style={styles.resultPercentage}>
                %{percentage}
              </Text>
              <Text style={styles.resultTitle}>
                {percentage >= 80
                  ? "Harika bir sonuç!"
                  : percentage >= 50
                    ? "Güzel ilerleme!"
                    : "Çalışmaya devam et!"}
              </Text>

              <View style={styles.resultStats}>
                <View style={styles.resultStat}>
                  <Text style={styles.resultStatNumber}>
                    {correctCount}
                  </Text>
                  <Text style={styles.resultStatLabel}>Doğru</Text>
                </View>
                <View style={styles.resultDivider} />
                <View style={styles.resultStat}>
                  <Text style={styles.resultStatNumber}>
                    {wrongAnswers.length}
                  </Text>
                  <Text style={styles.resultStatLabel}>Yanlış</Text>
                </View>
                <View style={styles.resultDivider} />
                <View style={styles.resultStat}>
                  <Text style={styles.resultStatNumber}>
                    {answers.length}
                  </Text>
                  <Text style={styles.resultStatLabel}>Toplam</Text>
                </View>
              </View>
            </View>

            <View style={styles.saveStatusCard}>
              {isSavingResult ? (
                <>
                  <ActivityIndicator color={COLORS.gold} />
                  <Text style={styles.saveStatusText}>
                    Test sonucu kaydediliyor...
                  </Text>
                </>
              ) : isResultSaved ? (
                <>
                  <Text style={styles.saveStatusIcon}>✓</Text>
                  <Text style={styles.saveStatusText}>
                    Test sonucu başarıyla kaydedildi.
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.saveErrorText}>
                    Test sonucu henüz kaydedilmedi.
                  </Text>
                  <Pressable
                    style={styles.retrySaveButton}
                    onPress={() => persistQuizResult(answers)}
                  >
                    <Text style={styles.retrySaveText}>
                      Tekrar Kaydet
                    </Text>
                  </Pressable>
                </>
              )}
            </View>

            <Text style={styles.sectionTitle}>
              Yanlış cevapların
            </Text>

            {wrongAnswers.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  Harika! Tüm soruları doğru cevapladın.
                </Text>
              </View>
            ) : (
              wrongAnswers.map((answer, index) => (
                <View
                  key={`${answer.question.id}-${index}`}
                  style={styles.wrongCard}
                >
                  <Text style={styles.wrongQuestion}>
                    {answer.question.question}
                  </Text>
                  <Text style={styles.wrongAnswer}>
                    Senin cevabın: {answer.selectedAnswer}
                  </Text>
                  <Text style={styles.correctAnswer}>
                    Doğru cevap: {answer.question.correctAnswer}
                  </Text>
                </View>
              ))
            )}

            <Pressable
              style={styles.historyButton}
              onPress={() => router.push("/(main)/quiz-history")}
            >
              <Text style={styles.historyButtonText}>
                Test Geçmişimi Gör →
              </Text>
            </Pressable>

            <Pressable
              style={styles.historyButton}
              onPress={() =>
                router.push("/(main)/quiz-wrong-answers")
              }
            >
              <Text style={styles.historyButtonText}>
                Yanlış Cevaplarım →
              </Text>
            </Pressable>

            <Pressable
              style={styles.startButton}
              onPress={resetQuiz}
            >
              <Text style={styles.startButtonText}>
                Yeni Test Oluştur
              </Text>
            </Pressable>
          </View>
        ) : (
          <View>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>
                Soru {currentIndex + 1} / {questions.length}
              </Text>
              <Text style={styles.progressLabel}>
                {Math.round(
                  ((currentIndex + 1) / questions.length) * 100
                )}
                %
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${
                      ((currentIndex + 1) / questions.length) * 100
                    }%`,
                  },
                ]}
              />
            </View>

            <View style={styles.questionCard}>
              <Text style={styles.questionEyebrow}>
                {currentQuestion.direction === "en-to-tr"
                  ? "İNGİLİZCE KELİMENİN ANLAMI"
                  : "İNGİLİZCE KARŞILIĞINI BUL"}
              </Text>
              <Text style={styles.questionText}>
                {currentQuestion.question}
              </Text>
              <Text style={styles.questionHint}>
                Doğru seçeneği işaretle.
              </Text>
            </View>

            <View style={styles.optionsContainer}>
              {currentQuestion.options.map((option, index) => {
                const isSelected = selectedAnswer === option;

                return (
                  <Pressable
                    key={`${currentQuestion.id}-${index}`}
                    style={[
                      styles.optionButton,
                      isSelected && styles.optionButtonSelected,
                    ]}
                    onPress={() => setSelectedAnswer(option)}
                  >
                    <View
                      style={[
                        styles.optionLetter,
                        isSelected && styles.optionLetterSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionLetterText,
                          isSelected &&
                            styles.optionLetterTextSelected,
                        ]}
                      >
                        {String.fromCharCode(65 + index)}
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.optionText,
                        isSelected && styles.optionTextSelected,
                      ]}
                    >
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              style={[
                styles.startButton,
                selectedAnswer === null && styles.disabledButton,
              ]}
              onPress={submitAnswer}
              disabled={selectedAnswer === null}
            >
              <Text style={styles.startButtonText}>
                {currentIndex + 1 === questions.length
                  ? "Testi Bitir"
                  : "Sonraki Soru"}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 26,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backText: {
    fontSize: 30,
    color: COLORS.navy,
    marginTop: -4,
  },
  headerText: {
    marginLeft: 14,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.navy,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  heroCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 24,
    padding: 24,
    marginBottom: 18,
  },
  heroIcon: {
    fontSize: 30,
    color: COLORS.gold,
    marginBottom: 14,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#FFFFFF",
    marginBottom: 9,
  },
  heroDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: "#D8DFE9",
  },
  historyButton: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.gold,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  historyButtonText: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.navy,
    marginBottom: 13,
    marginTop: 10,
  },
  countRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 22,
  },
  countButton: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 17,
    alignItems: "center",
  },
  countButtonActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.gold,
  },
  countNumber: {
    fontSize: 23,
    fontWeight: "800",
    color: COLORS.navy,
  },
  countNumberActive: {
    color: COLORS.gold,
  },
  countLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  countLabelActive: {
    color: "#FFFFFF",
  },
  directionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
    marginBottom: 10,
  },
  directionCardActive: {
    borderColor: COLORS.gold,
    backgroundColor: "#FBF8F1",
  },
  directionContent: {
    flex: 1,
  },
  directionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.navy,
  },
  directionDescription: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  radio: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  radioActive: {
    borderColor: COLORS.gold,
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: COLORS.gold,
  },
  startButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 16,
    paddingVertical: 17,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 22,
  },
  startButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.45,
  },
  loadingCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 30,
    alignItems: "center",
    gap: 14,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.navy,
  },
  progressTrack: {
    height: 7,
    backgroundColor: COLORS.border,
    borderRadius: 5,
    overflow: "hidden",
    marginBottom: 28,
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.gold,
    borderRadius: 5,
  },
  questionCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 23,
    padding: 25,
    minHeight: 190,
    justifyContent: "center",
    marginBottom: 20,
  },
  questionEyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: COLORS.gold,
    marginBottom: 18,
  },
  questionText: {
    fontSize: 29,
    fontWeight: "800",
    color: "#FFFFFF",
    lineHeight: 37,
  },
  questionHint: {
    fontSize: 12,
    color: "#C8D0DC",
    marginTop: 12,
  },
  optionsContainer: {
    gap: 11,
  },
  optionButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 15,
    minHeight: 62,
  },
  optionButtonSelected: {
    borderColor: COLORS.gold,
    backgroundColor: "#FBF8F1",
  },
  optionLetter: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
  optionLetterSelected: {
    backgroundColor: COLORS.navy,
  },
  optionLetterText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.navy,
  },
  optionLetterTextSelected: {
    color: COLORS.gold,
  },
  optionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.text,
  },
  optionTextSelected: {
    color: COLORS.navy,
    fontWeight: "800",
  },
  resultCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 24,
    padding: 25,
    alignItems: "center",
    marginBottom: 18,
  },
  resultEyebrow: {
    fontSize: 10,
    letterSpacing: 1.5,
    fontWeight: "800",
    color: COLORS.gold,
  },
  resultPercentage: {
    fontSize: 58,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 12,
  },
  resultTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#FFFFFF",
    marginTop: 4,
  },
  resultStats: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    width: "100%",
    marginTop: 27,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: "#40506A",
  },
  resultStat: {
    alignItems: "center",
    flex: 1,
  },
  resultStatNumber: {
    fontSize: 23,
    fontWeight: "800",
    color: COLORS.gold,
  },
  resultStatLabel: {
    fontSize: 11,
    color: "#D8DFE9",
    marginTop: 5,
  },
  resultDivider: {
    width: 1,
    height: 34,
    backgroundColor: "#40506A",
  },
  saveStatusCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    alignItems: "center",
    marginBottom: 18,
    gap: 8,
  },
  saveStatusIcon: {
    color: COLORS.success,
    fontSize: 20,
    fontWeight: "900",
  },
  saveStatusText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  saveErrorText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: "700",
  },
  retrySaveButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginTop: 3,
  },
  retrySaveText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  emptyCard: {
    padding: 20,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    color: COLORS.success,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  wrongCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
    marginBottom: 10,
  },
  wrongQuestion: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.navy,
    marginBottom: 10,
  },
  wrongAnswer: {
    fontSize: 12,
    color: COLORS.danger,
    marginBottom: 6,
  },
  correctAnswer: {
    fontSize: 12,
    color: COLORS.success,
    fontWeight: "700",
  },
});

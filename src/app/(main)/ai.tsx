
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";

import { COLORS } from "../../constants/colors";
import {
  sendAiMessage,
  type AiLevel,
  type AiMessage,
  type AiMode,
} from "../../lib/ai";

const STORAGE_KEY = "@englistep_ai_chat";

const MODES: {
  id: AiMode;
  title: string;
  emoji: string;
  description: string;
}[] = [
  {
    id: "chat",
    title: "Sohbet",
    emoji: "💬",
    description: "İngilizce pratik yap",
  },
  {
    id: "vocabulary",
    title: "Kelime",
    emoji: "📚",
    description: "Kelime öğren",
  },
  {
    id: "grammar",
    title: "Dil bilgisi",
    emoji: "📝",
    description: "Gramer öğren",
  },
  {
    id: "translation",
    title: "Çeviri",
    emoji: "🌍",
    description: "Çeviri yap",
  },
  {
    id: "writing",
    title: "Yazı kontrolü",
    emoji: "✍️",
    description: "Yazılarını geliştir",
  },
  {
    id: "quiz",
    title: "Test oluştur",
    emoji: "🎯",
    description: "Bilgini ölç",
  },
];

const LEVELS: AiLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

const INITIAL_MESSAGE: AiMessage = {
  role: "assistant",
  content:
    "Merhaba! Ben EngliStep AI. İngilizce öğrenme yolculuğunda sana yardımcı olmak için buradayım. 😊\n\nBir çalışma modu seçebilir veya doğrudan bana soru sorabilirsin.",
};

export default function AiScreen() {
  const router = useRouter();
  const listRef = useRef<FlatList<AiMessage>>(null);

  const [messages, setMessages] = useState<AiMessage[]>([
    INITIAL_MESSAGE,
  ]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<AiMode>("chat");
  const [level, setLevel] = useState<AiLevel>("A1");
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadHistory() {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);

        if (saved && mounted) {
          const parsed: unknown = JSON.parse(saved);

          if (Array.isArray(parsed)) {
            const validMessages = parsed.filter(
              (item): item is AiMessage =>
                typeof item === "object" &&
                item !== null &&
                (item as AiMessage).role !== undefined &&
                ((item as AiMessage).role === "user" ||
                  (item as AiMessage).role === "assistant") &&
                typeof (item as AiMessage).content === "string"
            );

            if (validMessages.length > 0) {
              setMessages(validMessages);
            }
          }
        }
      } catch (error) {
        console.error("AI sohbet geçmişi yüklenemedi:", error);
      } finally {
        if (mounted) {
          setHistoryLoaded(true);
        }
      }
    }

    loadHistory();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!historyLoaded) return;

    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(messages)
    ).catch((error) => {
      console.error("AI sohbet geçmişi kaydedilemedi:", error);
    });
  }, [messages, historyLoaded]);

  // Klavye açılıp kapandığında mesaj listesini ve ekranı güncelle.
  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";

    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSubscription = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);

      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 200);
    });

    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 120);
  }, []);

  const handleSend = async () => {
    const message = input.trim();

    if (!message || loading || !historyLoaded) return;

    if (message.length > 4000) {
      Alert.alert(
        "Mesaj çok uzun",
        "Mesajın en fazla 4000 karakter olabilir."
      );
      return;
    }

    const userMessage: AiMessage = {
      role: "user",
      content: message,
    };

    const previousMessages = messages.filter(
      (item) => item !== INITIAL_MESSAGE
    );

    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setInput("");
    setLoading(true);
    scrollToBottom();

    try {
      const answer = await sendAiMessage({
        message,
        mode,
        level,
        history: previousMessages.slice(-12),
      });

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: answer,
        },
      ]);
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Beklenmeyen bir hata oluştu.";

      Alert.alert("AI yanıt veremedi", errorMessage);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  const clearChat = () => {
    Alert.alert(
      "Sohbeti temizle",
      "Tüm sohbet geçmişini silmek istediğine emin misin?",
      [
        {
          text: "Vazgeç",
          style: "cancel",
        },
        {
          text: "Temizle",
          style: "destructive",
          onPress: async () => {
            setMessages([INITIAL_MESSAGE]);
            await AsyncStorage.removeItem(STORAGE_KEY);
          },
        },
      ]
    );
  };

  const renderMessage = ({ item }: { item: AiMessage }) => {
    const isUser = item.role === "user";

    return (
      <View
        style={[
          styles.messageRow,
          isUser && styles.userMessageRow,
        ]}
      >
        {!isUser && (
          <View style={styles.aiAvatar}>
            <Text style={styles.aiAvatarText}>AI</Text>
          </View>
        )}

        <View
          style={[
            styles.messageBubble,
            isUser
              ? styles.userBubble
              : styles.assistantBubble,
          ]}
        >
          <Text
            style={[
              styles.messageText,
              isUser && styles.userMessageText,
            ]}
          >
            {item.content}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "bottom"]}
    >
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>

          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle}>EngliStep AI</Text>
            <Text style={styles.headerSubtitle}>
              Yapay zekâ destekli İngilizce asistanın
            </Text>
          </View>

          <Pressable
            style={styles.clearButton}
            onPress={clearChat}
          >
            <Text style={styles.clearButtonText}>Temizle</Text>
          </Pressable>
        </View>

        {!keyboardVisible && (
          <View style={styles.settingsCard}>
            <Text style={styles.settingLabel}>
              ÇALIŞMA MODU
            </Text>

            <View style={styles.modeGrid}>
              {MODES.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => setMode(item.id)}
                  style={[
                    styles.modeButton,
                    mode === item.id && styles.selectedModeButton,
                  ]}
                >
                  <Text style={styles.modeEmoji}>
                    {item.emoji}
                  </Text>
                  <Text
                    style={[
                      styles.modeTitle,
                      mode === item.id && styles.selectedModeTitle,
                    ]}
                  >
                    {item.title}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.levelRow}>
              <Text style={styles.settingLabel}>
                İNGİLİZCE SEVİYEN
              </Text>

              <View style={styles.levelOptions}>
                {LEVELS.map((item) => (
                  <Pressable
                    key={item}
                    onPress={() => setLevel(item)}
                    style={[
                      styles.levelButton,
                      level === item && styles.selectedLevelButton,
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
            </View>
          </View>
        )}

        <FlatList
          ref={listRef}
          style={styles.messageListContainer}
          data={messages}
          keyExtractor={(_, index) => index.toString()}
          renderItem={renderMessage}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === "ios" ? "interactive" : "on-drag"
          }
          onContentSizeChange={scrollToBottom}
          ListFooterComponent={
            loading ? (
              <View style={styles.loadingRow}>
                <View style={styles.aiAvatar}>
                  <Text style={styles.aiAvatarText}>AI</Text>
                </View>
                <View style={styles.loadingBubble}>
                  <ActivityIndicator
                    size="small"
                    color={COLORS.gold}
                  />
                  <Text style={styles.loadingText}>
                    Yanıt hazırlanıyor...
                  </Text>
                </View>
              </View>
            ) : undefined
          }
        />

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder="İngilizce hakkında bir şey sor..."
            placeholderTextColor={COLORS.textSecondary}
            multiline
            maxLength={4000}
            editable={!loading && historyLoaded}
            textAlignVertical="top"
            blurOnSubmit={false}
          />

          <Pressable
            style={[
              styles.sendButton,
              (!input.trim() || loading) && styles.disabledSendButton,
            ]}
            onPress={handleSend}
            disabled={!input.trim() || loading || !historyLoaded}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.sendButtonText}>➤</Text>
            )}
          </Pressable>
        </View>

        {!keyboardVisible && (
          <Text style={styles.footerNote}>
            EngliStep AI · Öğrenmeye devam et
          </Text>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardContainer: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    color: COLORS.navy,
    fontSize: 30,
    lineHeight: 34,
    marginTop: -3,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "800",
  },
  headerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 3,
  },
  clearButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  clearButtonText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: "700",
  },
  settingsCard: {
    backgroundColor: COLORS.surface,
    margin: 14,
    marginBottom: 4,
    borderRadius: 16,
    padding: 14,
  },
  settingLabel: {
    color: COLORS.textSecondary,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  modeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 11,
  },
  modeButton: {
    width: "31%",
    minHeight: 66,
    backgroundColor: COLORS.surfaceSecondary,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    padding: 7,
    borderWidth: 1,
    borderColor: "transparent",
  },
  selectedModeButton: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.gold,
  },
  modeEmoji: {
    fontSize: 18,
    marginBottom: 4,
  },
  modeTitle: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: "700",
    textAlign: "center",
  },
  selectedModeTitle: {
    color: COLORS.goldLight,
  },
  levelRow: {
    marginTop: 16,
  },
  levelOptions: {
    flexDirection: "row",
    gap: 7,
    marginTop: 9,
  },
  levelButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: "center",
  },
  selectedLevelButton: {
    backgroundColor: COLORS.gold,
  },
  levelText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: "800",
  },
  selectedLevelText: {
    color: COLORS.navy,
  },
  messageListContainer: {
    flex: 1,
  },
  messageList: {
    paddingHorizontal: 15,
    paddingTop: 18,
    paddingBottom: 18,
    flexGrow: 1,
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 14,
    gap: 8,
  },
  userMessageRow: {
    justifyContent: "flex-end",
  },
  aiAvatar: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  aiAvatarText: {
    color: COLORS.goldLight,
    fontSize: 10,
    fontWeight: "800",
  },
  messageBubble: {
    maxWidth: "82%",
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 15,
  },
  assistantBubble: {
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: 4,
  },
  userBubble: {
    backgroundColor: COLORS.navy,
    borderBottomRightRadius: 4,
  },
  messageText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 21,
  },
  userMessageText: {
    color: "#FFFFFF",
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  loadingBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10,
  },
  textInput: {
    flex: 1,
    minHeight: 45,
    maxHeight: 110,
    backgroundColor: COLORS.surfaceSecondary,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    color: COLORS.text,
    fontSize: 13,
  },
  sendButton: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  disabledSendButton: {
    opacity: 0.45,
  },
  sendButtonText: {
    color: COLORS.goldLight,
    fontSize: 19,
    fontWeight: "800",
  },
  footerNote: {
    color: COLORS.textSecondary,
    fontSize: 9,
    textAlign: "center",
    paddingBottom: 5,
    backgroundColor: COLORS.surface,
  },
});

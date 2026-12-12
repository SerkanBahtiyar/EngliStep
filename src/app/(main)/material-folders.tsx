
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { COLORS } from "../../constants/colors";
import {
  createMaterialFolder,
  deleteMaterialFolder,
  getAllMaterialFolders,
} from "../../repositories/material.repository";
import type { MaterialFolder } from "../../types/material";

export default function MaterialFoldersScreen() {
  const router = useRouter();

  const [folders, setFolders] = useState<MaterialFolder[]>([]);
  const [folderName, setFolderName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadFolders = useCallback(async () => {
    try {
      setLoading(true);
      const result = await getAllMaterialFolders();
      setFolders(result);
    } catch (error) {
      console.error("Klasörler yüklenemedi:", error);
      Alert.alert("Hata", "Klasörler yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadFolders();
    }, [loadFolders])
  );

  const handleCreateFolder = async () => {
    const name = folderName.trim();

    if (!name) {
      Alert.alert("Klasör adı gerekli", "Lütfen bir klasör adı yaz.");
      return;
    }

    const exists = folders.some(
      (folder) =>
        folder.name.toLocaleLowerCase("tr") ===
        name.toLocaleLowerCase("tr")
    );

    if (exists) {
      Alert.alert("Klasör mevcut", "Bu isimde bir klasör zaten var.");
      return;
    }

    try {
      setSaving(true);
      await createMaterialFolder(name);
      setFolderName("");
      await loadFolders();
      Alert.alert("Başarılı", "Klasörün oluşturuldu.");
    } catch (error) {
      console.error("Klasör oluşturulamadı:", error);
      Alert.alert("Hata", "Klasör oluşturulamadı. Tekrar dene.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFolder = (folder: MaterialFolder) => {
    Alert.alert(
      "Klasörü sil",
      `"${folder.name}" klasörünü silmek istiyor musun? İçindeki materyaller silinmez, klasörsüz hâle gelir.`,
      [
        {
          text: "Vazgeç",
          style: "cancel",
        },
        {
          text: "Sil",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteMaterialFolder(folder.id);
              await loadFolders();
            } catch (error) {
              console.error("Klasör silinemedi:", error);
              Alert.alert("Hata", "Klasör silinemedi.");
            }
          },
        },
      ]
    );
  };

  const openFolder = (folder: MaterialFolder) => {
    router.push({
      pathname: "/(main)/material-folder" as any,
      params: { id: folder.id },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View style={styles.headerInfo}>
          <Text style={styles.eyebrow}>LEARNING LIBRARY</Text>
          <Text style={styles.title}>Klasörlerim</Text>
          <Text style={styles.subtitle}>
            Materyallerini konularına göre düzenle.
          </Text>
        </View>
      </View>

      <View style={styles.createCard}>
        <Text style={styles.cardTitle}>Yeni klasör oluştur</Text>
        <Text style={styles.cardDescription}>
          Örneğin Grammar, Vocabulary veya Reading.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Klasör adı"
          placeholderTextColor={COLORS.textSecondary}
          value={folderName}
          onChangeText={setFolderName}
          maxLength={40}
          returnKeyType="done"
          onSubmitEditing={handleCreateFolder}
        />

        <Pressable
          style={[
            styles.createButton,
            saving && styles.disabledButton,
          ]}
          onPress={handleCreateFolder}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.createButtonText}>
              + Klasör oluştur
            </Text>
          )}
        </Pressable>
      </View>

      <View style={styles.listHeader}>
        <View>
          <Text style={styles.sectionTitle}>Kayıtlı klasörler</Text>
          <Text style={styles.sectionSubtitle}>
            {folders.length} klasör
          </Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color={COLORS.gold}
          style={styles.loader}
        />
      ) : (
        <FlatList
          data={folders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.folderList}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.folderCard}>
              <Pressable
                style={styles.folderMain}
                onPress={() => openFolder(item)}
              >
                <View style={styles.folderIconContainer}>
                  <Text style={styles.folderIcon}>▰</Text>
                </View>

                <View style={styles.folderInfo}>
                  <Text style={styles.folderName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.folderMeta}>
                    Klasörü aç
                  </Text>
                </View>

                <Text style={styles.arrow}>›</Text>
              </Pressable>

              <Pressable
                style={styles.deleteButton}
                onPress={() => handleDeleteFolder(item)}
                hitSlop={8}
              >
                <Text style={styles.deleteText}>Sil</Text>
              </Pressable>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>▰</Text>
              <Text style={styles.emptyTitle}>
                Henüz klasörün yok
              </Text>
              <Text style={styles.emptyText}>
                Yukarıdaki alandan ilk klasörünü oluşturabilirsin.
              </Text>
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
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 22,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backText: {
    color: COLORS.navy,
    fontSize: 32,
    lineHeight: 36,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 13,
  },
  eyebrow: {
    color: COLORS.gold,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 2,
  },
  title: {
    color: COLORS.navy,
    fontSize: 25,
    fontWeight: "800",
    marginTop: 3,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  createCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 25,
  },
  cardTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "800",
  },
  cardDescription: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 5,
    marginBottom: 15,
  },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: COLORS.text,
    fontSize: 13,
  },
  createButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 12,
  },
  disabledButton: {
    opacity: 0.6,
  },
  createButtonText: {
    color: COLORS.goldLight,
    fontSize: 13,
    fontWeight: "800",
  },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "800",
  },
  sectionSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  folderList: {
    paddingBottom: 30,
    flexGrow: 1,
  },
  folderCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 10,
    minHeight: 76,
  },
  folderMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
  },
  folderIconContainer: {
    width: 45,
    height: 45,
    flexShrink: 0,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSecondary,
    justifyContent: "center",
    alignItems: "center",
  },
  folderIcon: {
    color: COLORS.gold,
    fontSize: 23,
  },
  folderInfo: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
  },
  folderName: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "800",
    flexShrink: 1,
  },
  folderMeta: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  arrow: {
    color: COLORS.textSecondary,
    fontSize: 23,
    marginLeft: 5,
    marginRight: 5,
  },
  deleteButton: {
    width: 48,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: "#FCECE9",
  },
  deleteText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: "700",
  },
  loader: {
    marginTop: 35,
  },
  empty: {
    alignItems: "center",
    paddingTop: 45,
    paddingHorizontal: 25,
  },
  emptyIcon: {
    color: COLORS.gold,
    fontSize: 42,
    marginBottom: 14,
  },
  emptyTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "800",
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 8,
  },
});

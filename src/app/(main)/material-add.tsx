
import { useCallback, useEffect, useState } from "react";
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
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";

import { COLORS } from "../../constants/colors";
import {
  createMaterial,
  getAllMaterialFolders,
} from "../../repositories/material.repository";
import type {
  MaterialFileType,
  MaterialFolder,
} from "../../types/material";

type SelectedFile = {
  uri: string;
  name: string;
  size: number;
  type: MaterialFileType;
};

export default function MaterialAddScreen() {
  const router = useRouter();

  const [selectedFile, setSelectedFile] =
    useState<SelectedFile | null>(null);
  const [fileName, setFileName] = useState("");
  const [description, setDescription] = useState("");
  const [folders, setFolders] = useState<MaterialFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] =
    useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadFolders = useCallback(async () => {
    try {
      const result = await getAllMaterialFolders();
      setFolders(result);
    } catch (error) {
      console.error("Klasörler yüklenemedi:", error);
    }
  }, []);

  useEffect(() => {
    loadFolders();
  }, [loadFolders]);

  const pickPdf = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) return;

      const asset = result.assets[0];

      console.log("PDF URI:", asset.uri);
      console.log("PDF adı:", asset.name);
      console.log("PDF boyutu:", asset.size);

      const fileInfo = await FileSystem.getInfoAsync(asset.uri);

      console.log("PDF dosya bilgisi:", fileInfo);

      if (!fileInfo.exists) {
        Alert.alert(
          "Dosya okunamadı",
          "Seçtiğin PDF geçici depolama alanına kopyalanamadı. Başka bir PDF deneyebilir misin?"
        );
        return;
      }

      setSelectedFile({
        uri: asset.uri,
        name: asset.name,
        size: asset.size ?? 0,
        type: "pdf",
      });

      setFileName(asset.name);
    } catch (error) {
      console.error("PDF seçme hatası:", error);

      Alert.alert(
        "PDF hatası",
        error instanceof Error ? error.message : String(error)
      );
    }
  };

  const pickImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "İzin gerekli",
          "Görsel seçebilmek için galeri izni vermelisin."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 1,
      });

      if (result.canceled) return;

      const asset = result.assets[0];

      const extension =
        asset.fileName?.split(".").pop() ||
        asset.uri.split(".").pop()?.split("?")[0] ||
        "jpg";

      const name =
        asset.fileName || `gorsel-${Date.now()}.${extension}`;

      setSelectedFile({
        uri: asset.uri,
        name,
        size: asset.fileSize ?? 0,
        type: "image",
      });

      setFileName(name);
    } catch (error) {
      console.error("Görsel seçilemedi:", error);

      Alert.alert(
        "Hata",
        error instanceof Error ? error.message : "Görsel seçilemedi."
      );
    }
  };

  const saveMaterial = async () => {
    if (!selectedFile) {
      Alert.alert(
        "Materyal seçilmedi",
        "Önce bir PDF veya görsel seç."
      );
      return;
    }

    if (!fileName.trim()) {
      Alert.alert(
        "Dosya adı gerekli",
        "Materyal için bir isim gir."
      );
      return;
    }

    if (!FileSystem.documentDirectory) {
      Alert.alert(
        "Depolama hatası",
        "Uygulamanın dosya depolama alanına erişilemiyor."
      );
      return;
    }

    try {
      setSaving(true);

      const directory =
        `${FileSystem.documentDirectory}materials/`;

      const directoryInfo =
        await FileSystem.getInfoAsync(directory);

      if (!directoryInfo.exists) {
        await FileSystem.makeDirectoryAsync(directory, {
          intermediates: true,
        });
      }

      const extension = selectedFile.name.includes(".")
        ? selectedFile.name.split(".").pop() || "jpg"
        : selectedFile.type === "pdf"
          ? "pdf"
          : "jpg";

      const safeExtension = extension
        .replace(/[^a-zA-Z0-9]/g, "")
        .toLowerCase() || (selectedFile.type === "pdf" ? "pdf" : "jpg");

      const destinationUri =
        `${directory}${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.${safeExtension}`;

      console.log("Kaynak dosya:", selectedFile.uri);
      console.log("Hedef dosya:", destinationUri);

      const sourceInfo =
        await FileSystem.getInfoAsync(selectedFile.uri);

      console.log("Kaynak dosya bilgisi:", sourceInfo);

      if (!sourceInfo.exists) {
        throw new Error(
          "Seçilen dosya artık okunamıyor. Lütfen dosyayı yeniden seç."
        );
      }

      await FileSystem.copyAsync({
        from: selectedFile.uri,
        to: destinationUri,
      });

      const copiedFileInfo =
        await FileSystem.getInfoAsync(destinationUri);

      if (!copiedFileInfo.exists) {
        throw new Error("Dosya uygulamanın depolama alanına kopyalanamadı.");
      }

      await createMaterial({
        fileName: fileName.trim(),
        fileType: selectedFile.type,
        fileSize: selectedFile.size,
        localUri: destinationUri,
        folderId: selectedFolderId,
        description: description.trim() || null,
      });

      Alert.alert(
        "Başarılı",
        "Materyalin kütüphanene eklendi.",
        [
          {
            text: "Tamam",
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      console.error("Materyal kaydedilemedi:", error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : String(error);

      Alert.alert(
        "Kayıt başarısız",
        `Materyal kaydedilemedi.\n\nHata: ${errorMessage}`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>MY LEARNING LIBRARY</Text>
            <Text style={styles.title}>Materyal Ekle</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          Materyal türünü seç
        </Text>

        <View style={styles.typeContainer}>
          <Pressable style={styles.typeCard} onPress={pickPdf}>
            <View style={styles.pdfIcon}>
              <Text style={styles.typeIconText}>PDF</Text>
            </View>

            <Text style={styles.typeTitle}>PDF Dosyası</Text>

            <Text style={styles.typeDescription}>
              Ders notları ve kitaplar
            </Text>
          </Pressable>

          <Pressable style={styles.typeCard} onPress={pickImage}>
            <View style={styles.imageIcon}>
              <Text style={styles.typeIconText}>IMG</Text>
            </View>

            <Text style={styles.typeTitle}>Görsel</Text>

            <Text style={styles.typeDescription}>
              Fotoğraf ve ekran görüntüsü
            </Text>
          </Pressable>
        </View>

        {selectedFile && (
          <View style={styles.selectedCard}>
            <View style={styles.selectedIcon}>
              <Text style={styles.selectedIconText}>
                {selectedFile.type === "pdf" ? "PDF" : "IMG"}
              </Text>
            </View>

            <View style={styles.selectedInfo}>
              <Text style={styles.selectedName} numberOfLines={2}>
                {selectedFile.name}
              </Text>

              <Text style={styles.selectedSize}>
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
              </Text>
            </View>

            <Pressable
              onPress={() => {
                setSelectedFile(null);
                setFileName("");
              }}
            >
              <Text style={styles.removeText}>✕</Text>
            </Pressable>
          </View>
        )}

        <Text style={styles.sectionTitle}>
          Materyal bilgileri
        </Text>

        <Text style={styles.fieldLabel}>Materyal adı</Text>

        <TextInput
          style={styles.input}
          placeholder="Materyal adını gir..."
          placeholderTextColor={COLORS.textSecondary}
          value={fileName}
          onChangeText={setFileName}
        />

        <Text style={styles.fieldLabel}>Açıklama</Text>

        <TextInput
          style={[styles.input, styles.descriptionInput]}
          placeholder="Materyal hakkında kısa bir açıklama..."
          placeholderTextColor={COLORS.textSecondary}
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
        />

        <View style={styles.folderHeader}>
          <Text style={styles.sectionTitle}>Klasör seç</Text>

          <Pressable onPress={loadFolders}>
            <Text style={styles.refreshText}>Yenile</Text>
          </Pressable>
        </View>

        <View style={styles.folderOptions}>
          <Pressable
            style={[
              styles.folderOption,
              selectedFolderId === null &&
                styles.selectedFolderOption,
            ]}
            onPress={() => setSelectedFolderId(null)}
          >
            <Text
              style={[
                styles.folderOptionText,
                selectedFolderId === null &&
                  styles.selectedFolderText,
              ]}
            >
              Klasörsüz
            </Text>
          </Pressable>

          {folders.map((folder) => (
            <Pressable
              key={folder.id}
              style={[
                styles.folderOption,
                selectedFolderId === folder.id &&
                  styles.selectedFolderOption,
              ]}
              onPress={() => setSelectedFolderId(folder.id)}
            >
              <Text
                style={[
                  styles.folderOptionText,
                  selectedFolderId === folder.id &&
                    styles.selectedFolderText,
                ]}
              >
                {folder.name}
              </Text>
            </Pressable>
          ))}
        </View>

        {folders.length === 0 && (
          <Text style={styles.noFolderText}>
            Henüz klasör oluşturmadın. Materyalini şimdilik klasörsüz
            kaydedebilirsin.
          </Text>
        )}

        <Pressable
          style={[
            styles.saveButton,
            saving && styles.disabledButton,
          ]}
          onPress={saveMaterial}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={COLORS.goldLight} />
          ) : (
            <Text style={styles.saveButtonText}>
              Materyali Kaydet
            </Text>
          )}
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
  content: {
    paddingHorizontal: 20,
    paddingBottom: 35,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 25,
    gap: 14,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.navy,
    justifyContent: "center",
    alignItems: "center",
  },
  backText: {
    color: COLORS.goldLight,
    fontSize: 30,
    marginTop: -4,
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    color: COLORS.gold,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 5,
  },
  title: {
    color: COLORS.navy,
    fontSize: 25,
    fontWeight: "800",
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 13,
  },
  typeContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  typeCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  pdfIcon: {
    width: 45,
    height: 45,
    borderRadius: 12,
    backgroundColor: "#FCECE9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 13,
  },
  imageIcon: {
    width: 45,
    height: 45,
    borderRadius: 12,
    backgroundColor: "#EAF2FA",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 13,
  },
  typeIconText: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: "800",
  },
  typeTitle: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800",
  },
  typeDescription: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 5,
  },
  selectedCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF2FA",
    borderRadius: 14,
    padding: 13,
    marginBottom: 23,
    gap: 12,
  },
  selectedIcon: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  selectedIconText: {
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: "800",
  },
  selectedInfo: {
    flex: 1,
  },
  selectedName: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: "700",
  },
  selectedSize: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 5,
  },
  removeText: {
    color: COLORS.danger,
    fontSize: 17,
    padding: 5,
  },
  fieldLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderRadius: 13,
    paddingHorizontal: 15,
    paddingVertical: 14,
    color: COLORS.text,
    fontSize: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 17,
  },
  descriptionInput: {
    minHeight: 95,
  },
  folderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  refreshText: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: "700",
  },
  folderOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
    marginBottom: 12,
  },
  folderOption: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  selectedFolderOption: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  folderOptionText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: "600",
  },
  selectedFolderText: {
    color: COLORS.goldLight,
  },
  noFolderText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    lineHeight: 18,
    marginBottom: 15,
  },
  saveButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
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

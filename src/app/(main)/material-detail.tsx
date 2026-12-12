
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { WebView } from "react-native-webview";
import * as FileSystem from "expo-file-system/legacy";

import { COLORS } from "../../constants/colors";
import {
  deleteMaterial,
  getMaterialById,
  getAllMaterialFolders,
  updateMaterial,
  toggleMaterialFavorite,
} from "../../repositories/material.repository";
import type { Material, MaterialFolder } from "../../types/material";

type EditMode = "name" | "description" | "folder" | null;

function createPdfHtml(base64: string) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {
          margin: 0;
          padding: 12px;
          background: #e9e9e9;
          font-family: Arial, sans-serif;
        }
        #pages {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
        }
        canvas {
          max-width: 100%;
          height: auto;
          background: white;
          box-shadow: 0 2px 8px rgba(0,0,0,.15);
        }
        #message {
          text-align: center;
          padding: 30px;
          color: #555;
        }
      </style>
    </head>
    <body>
      <div id="message">PDF hazırlanıyor...</div>
      <div id="pages"></div>

      <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
      <script>
        pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

        async function loadPdf() {
          try {
            const base64 = ${JSON.stringify(base64)};
            const binary = atob(base64);
            const bytes = new Uint8Array(binary.length);

            for (let i = 0; i < binary.length; i++) {
              bytes[i] = binary.charCodeAt(i);
            }

            const pdf = await pdfjsLib.getDocument({
              data: bytes
            }).promise;

            document.getElementById("message").remove();

            const container = document.getElementById("pages");

            for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
              const page = await pdf.getPage(pageNumber);
              const viewport = page.getViewport({ scale: 1.5 });

              const canvas = document.createElement("canvas");
              const context = canvas.getContext("2d");

              canvas.width = viewport.width;
              canvas.height = viewport.height;

              container.appendChild(canvas);

              await page.render({
                canvasContext: context,
                viewport: viewport
              }).promise;
            }
          } catch (error) {
            document.getElementById("message").innerText =
              "PDF görüntülenemedi. Lütfen internet bağlantını kontrol et.";
          }
        }

        loadPdf();
      </script>
    </body>
    </html>
  `;
}

export default function MaterialDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [material, setMaterial] = useState<Material | null>(null);
  const [folders, setFolders] = useState<MaterialFolder[]>([]);
  const [pdfHtml, setPdfHtml] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [actionsVisible, setActionsVisible] = useState(false);
  const [editMode, setEditMode] = useState<EditMode>(null);
  const [editValue, setEditValue] = useState("");
  const [saving, setSaving] = useState(false);

  const loadMaterial = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError("");

      const [result, folderResult] = await Promise.all([
        getMaterialById(id),
        getAllMaterialFolders(),
      ]);

      if (!result) {
        throw new Error("Materyal bulunamadı.");
      }

      setMaterial(result);
      setFolders(folderResult);

      if (result.file_type === "pdf") {
        const base64 = await FileSystem.readAsStringAsync(
          result.local_uri,
          {
            encoding: FileSystem.EncodingType.Base64,
          }
        );

        setPdfHtml(createPdfHtml(base64));
      } else {
        setPdfHtml(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Materyal yüklenemedi."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadMaterial();
  }, [loadMaterial]);

  const openEdit = (mode: EditMode) => {
    if (!material) return;

    setActionsVisible(false);

    if (mode === "name") {
      setEditValue(material.file_name);
    } else if (mode === "description") {
      setEditValue(material.description ?? "");
    }

    setEditMode(mode);
  };

  const handleSave = async () => {
    if (!material || !editMode || editMode === "folder") return;

    const value = editValue.trim();

    if (editMode === "name" && !value) {
      Alert.alert("Eksik bilgi", "Dosya adı boş bırakılamaz.");
      return;
    }

    try {
      setSaving(true);

      if (editMode === "name") {
        await updateMaterial(material.id, {
          fileName: value,
        });
      } else {
        await updateMaterial(material.id, {
          description: value || null,
        });
      }

      setEditMode(null);
      await loadMaterial();
      Alert.alert("Başarılı", "Değişikliklerin kaydedildi.");
    } catch (err) {
      console.error("Materyal güncellenemedi:", err);
      Alert.alert("Hata", "Değişiklikler kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const handleFolderChange = async (folderId: string | null) => {
    if (!material) return;

    try {
      setSaving(true);

      await updateMaterial(material.id, {
        folderId,
      });

      setEditMode(null);
      await loadMaterial();

      Alert.alert("Başarılı", "Materyalin klasörü değiştirildi.");
    } catch (err) {
      console.error("Klasör değiştirilemedi:", err);
      Alert.alert("Hata", "Klasör değiştirilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const handleFavorite = async () => {
    if (!material) return;

    try {
      await toggleMaterialFavorite(material.id);
      await loadMaterial();
    } catch (err) {
      console.error("Favori güncellenemedi:", err);
      Alert.alert("Hata", "Favori durumu değiştirilemedi.");
    }
  };

  const handleDelete = () => {
    if (!material) return;

    setActionsVisible(false);

    Alert.alert(
      "Materyali sil",
      `"${material.file_name}" dosyasını kalıcı olarak silmek istiyor musun?`,
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "Sil",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteMaterial(material.id);

              try {
                const fileInfo = await FileSystem.getInfoAsync(
                  material.local_uri
                );

                if (fileInfo.exists) {
                  await FileSystem.deleteAsync(material.local_uri);
                }
              } catch (fileError) {
                console.error("Yerel dosya silinemedi:", fileError);
              }

              router.back();
            } catch (err) {
              console.error("Materyal silinemedi:", err);
              Alert.alert("Hata", "Materyal silinemedi.");
            }
          },
        },
      ]
    );
  };

  const currentFolderName =
    folders.find((folder) => folder.id === material?.folder_id)?.name ??
    "Klasörsüz";

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {material?.file_name ?? "Materyal"}
          </Text>
          <Text style={styles.headerSubtitle}>
            {material?.file_type === "pdf"
              ? "PDF görüntüleyici"
              : "Görsel görüntüleyici"}
          </Text>
        </View>
      </View>

      <View style={styles.viewer}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.gold} />
            <Text style={styles.loadingText}>Materyal yükleniyor...</Text>
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.errorTitle}>Materyal açılamadı</Text>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => router.back()}
            >
              <Text style={styles.retryText}>Geri dön</Text>
            </Pressable>
          </View>
        ) : material?.file_type === "image" ? (
          <View style={styles.imageContainer}>
            <Image
              source={{ uri: material.local_uri }}
              style={styles.image}
              resizeMode="contain"
            />
          </View>
        ) : pdfHtml ? (
          <WebView
            source={{ html: pdfHtml }}
            style={styles.webview}
            originWhitelist={["*"]}
            javaScriptEnabled
            domStorageEnabled
            allowFileAccess
            scalesPageToFit
            setSupportMultipleWindows={false}
          />
        ) : (
          <View style={styles.center}>
            <Text style={styles.errorText}>PDF görüntülenemedi.</Text>
          </View>
        )}
      </View>

      {!loading && !error && material ? (
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          <View style={styles.bottomInfo}>
            <Text style={styles.bottomFileName} numberOfLines={1}>
              {material.file_name}
            </Text>
            <Text style={styles.bottomFolder} numberOfLines={1}>
              {currentFolderName}
            </Text>
          </View>

          <Pressable
            style={styles.actionsButton}
            onPress={() => setActionsVisible(true)}
          >
            <Text style={styles.actionsButtonIcon}>☰</Text>
            <Text style={styles.actionsButtonText}>İşlemler</Text>
          </Pressable>

          <Pressable
            style={[
              styles.favoriteButton,
              material.is_favorite === 1 && styles.favoriteActive,
            ]}
            onPress={handleFavorite}
          >
            <Text
              style={[
                styles.favoriteIcon,
                material.is_favorite === 1 && styles.favoriteIconActive,
              ]}
            >
              {material.is_favorite === 1 ? "★" : "☆"}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <Modal
        visible={actionsVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setActionsVisible(false)}
      >
        <View style={styles.sheetContainer}>
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setActionsVisible(false)}
          />

          <View
            style={[
              styles.actionSheet,
              { paddingBottom: Math.max(insets.bottom, 18) },
            ]}
          >
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Materyal işlemleri</Text>
                <Text style={styles.sheetSubtitle}>
                  Materyalini yönet ve düzenle.
                </Text>
              </View>

              <Pressable
                style={styles.sheetClose}
                onPress={() => setActionsVisible(false)}
              >
                <Text style={styles.sheetCloseText}>×</Text>
              </Pressable>
            </View>

            <Pressable
              style={styles.sheetItem}
              onPress={() => openEdit("name")}
            >
              <View style={styles.sheetIcon}>
                <Text style={styles.sheetIconText}>✎</Text>
              </View>
              <View style={styles.sheetItemInfo}>
                <Text style={styles.sheetItemTitle}>Adını düzenle</Text>
                <Text style={styles.sheetItemSubtitle}>
                  Materyalin görünen adını değiştir.
                </Text>
              </View>
              <Text style={styles.sheetArrow}>›</Text>
            </Pressable>

            <Pressable
              style={styles.sheetItem}
              onPress={() => openEdit("description")}
            >
              <View style={styles.sheetIcon}>
                <Text style={styles.sheetIconText}>☰</Text>
              </View>
              <View style={styles.sheetItemInfo}>
                <Text style={styles.sheetItemTitle}>Açıklama ekle</Text>
                <Text style={styles.sheetItemSubtitle}>
                  Materyal hakkında notlarını düzenle.
                </Text>
              </View>
              <Text style={styles.sheetArrow}>›</Text>
            </Pressable>

            <Pressable
              style={styles.sheetItem}
              onPress={() => openEdit("folder")}
            >
              <View style={styles.sheetIcon}>
                <Text style={styles.sheetIconText}>▰</Text>
              </View>
              <View style={styles.sheetItemInfo}>
                <Text style={styles.sheetItemTitle}>Klasör değiştir</Text>
                <Text style={styles.sheetItemSubtitle}>
                  Başka bir klasöre taşı.
                </Text>
              </View>
              <Text style={styles.sheetArrow}>›</Text>
            </Pressable>

            <Pressable
              style={[styles.sheetItem, styles.deleteItem]}
              onPress={handleDelete}
            >
              <View style={styles.deleteIcon}>
                <Text style={styles.deleteIconText}>⌫</Text>
              </View>
              <View style={styles.sheetItemInfo}>
                <Text style={styles.deleteTitle}>Materyali sil</Text>
                <Text style={styles.sheetItemSubtitle}>
                  Bu dosyayı kalıcı olarak kaldır.
                </Text>
              </View>
              <Text style={styles.sheetArrow}>›</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={editMode !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditMode(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {editMode === "folder" ? (
              <>
                <Text style={styles.modalTitle}>Klasör seç</Text>
                <Text style={styles.modalSubtitle}>
                  Materyalinin hangi klasörde bulunacağını belirle.
                </Text>

                <ScrollView style={styles.folderOptions}>
                  <Pressable
                    style={styles.folderOption}
                    onPress={() => handleFolderChange(null)}
                    disabled={saving}
                  >
                    <Text style={styles.folderOptionText}>Klasörsüz</Text>
                    {material?.folder_id === null ? (
                      <Text style={styles.selectedMark}>✓</Text>
                    ) : null}
                  </Pressable>

                  {folders.map((folder) => (
                    <Pressable
                      key={folder.id}
                      style={styles.folderOption}
                      onPress={() => handleFolderChange(folder.id)}
                      disabled={saving}
                    >
                      <Text style={styles.folderOptionText}>
                        ▰ {folder.name}
                      </Text>
                      {material?.folder_id === folder.id ? (
                        <Text style={styles.selectedMark}>✓</Text>
                      ) : null}
                    </Pressable>
                  ))}
                </ScrollView>

                {saving ? (
                  <ActivityIndicator color={COLORS.gold} />
                ) : null}

                <Pressable
                  style={styles.cancelButton}
                  onPress={() => setEditMode(null)}
                >
                  <Text style={styles.cancelText}>Kapat</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.modalTitle}>
                  {editMode === "name"
                    ? "Materyal adını düzenle"
                    : "Açıklamayı düzenle"}
                </Text>

                <TextInput
                  style={[
                    styles.modalInput,
                    editMode === "description" && styles.descriptionInput,
                  ]}
                  value={editValue}
                  onChangeText={setEditValue}
                  placeholder={
                    editMode === "name"
                      ? "Materyal adı"
                      : "Materyal hakkında bir açıklama yaz..."
                  }
                  placeholderTextColor={COLORS.textSecondary}
                  multiline={editMode === "description"}
                  maxLength={editMode === "name" ? 120 : 500}
                  autoFocus
                />

                <View style={styles.modalButtons}>
                  <Pressable
                    style={styles.cancelButton}
                    onPress={() => setEditMode(null)}
                    disabled={saving}
                  >
                    <Text style={styles.cancelText}>Vazgeç</Text>
                  </Pressable>

                  <Pressable
                    style={styles.saveButton}
                    onPress={handleSave}
                    disabled={saving}
                  >
                    {saving ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.saveText}>Kaydet</Text>
                    )}
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 11,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.surfaceSecondary,
    justifyContent: "center",
    alignItems: "center",
  },
  backText: {
    fontSize: 31,
    color: COLORS.navy,
    lineHeight: 35,
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.navy,
  },
  headerSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  viewer: {
    flex: 1,
    overflow: "hidden",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.textSecondary,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.navy,
    marginBottom: 8,
  },
  errorText: {
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 20,
    backgroundColor: COLORS.navy,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  imageContainer: {
    flex: 1,
    backgroundColor: "#202020",
    justifyContent: "center",
    alignItems: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  webview: {
    flex: 1,
    backgroundColor: "#E9E9E9",
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 17,
    paddingTop: 12,
    gap: 10,
  },
  bottomInfo: {
    flex: 1,
    minWidth: 0,
  },
  bottomFileName: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: "800",
  },
  bottomFolder: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  actionsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 43,
    gap: 7,
  },
  actionsButtonIcon: {
    color: COLORS.goldLight,
    fontSize: 15,
  },
  actionsButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  favoriteButton: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSecondary,
    justifyContent: "center",
    alignItems: "center",
  },
  favoriteActive: {
    backgroundColor: "#F9F0DD",
  },
  favoriteIcon: {
    fontSize: 25,
    color: COLORS.navy,
  },
  favoriteIconActive: {
    color: COLORS.gold,
  },
  sheetContainer: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(12, 22, 38, 0.48)",
  },
  actionSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingHorizontal: 21,
    paddingTop: 12,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 3,
    backgroundColor: COLORS.border,
    alignSelf: "center",
    marginBottom: 20,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  sheetTitle: {
    color: COLORS.navy,
    fontSize: 19,
    fontWeight: "900",
  },
  sheetSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  sheetClose: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetCloseText: {
    color: COLORS.navy,
    fontSize: 25,
    lineHeight: 29,
  },
  sheetItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sheetIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetIconText: {
    color: COLORS.gold,
    fontSize: 21,
  },
  sheetItemInfo: {
    flex: 1,
    marginLeft: 13,
  },
  sheetItemTitle: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800",
  },
  sheetItemSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  sheetArrow: {
    color: COLORS.textSecondary,
    fontSize: 24,
    marginLeft: 8,
  },
  deleteItem: {
    borderBottomWidth: 0,
  },
  deleteIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: "#FCECE9",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteIconText: {
    color: COLORS.danger,
    fontSize: 22,
  },
  deleteTitle: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: "800",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 22,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 20,
    maxHeight: "80%",
  },
  modalTitle: {
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: "800",
  },
  modalSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 6,
    marginBottom: 15,
  },
  modalInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 13,
    color: COLORS.text,
    fontSize: 14,
    marginTop: 16,
  },
  descriptionInput: {
    minHeight: 110,
    textAlignVertical: "top",
  },
  modalButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 11,
    alignItems: "center",
    backgroundColor: COLORS.surfaceSecondary,
    marginTop: 12,
  },
  cancelText: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "700",
  },
  saveButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.navy,
    marginTop: 12,
  },
  saveText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  folderOptions: {
    maxHeight: 260,
    marginTop: 12,
  },
  folderOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  folderOptionText: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "600",
  },
  selectedMark: {
    color: COLORS.success,
    fontSize: 18,
    fontWeight: "800",
  },
});

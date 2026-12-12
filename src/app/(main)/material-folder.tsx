
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { COLORS } from "../../constants/colors";
import {
  getAllMaterials,
  getAllMaterialFolders,
} from "../../repositories/material.repository";
import type { Material, MaterialFolder } from "../../types/material";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MaterialFolderScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [folder, setFolder] = useState<MaterialFolder | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);

  const loadFolder = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);

      const [allFolders, allMaterials] = await Promise.all([
        getAllMaterialFolders(),
        getAllMaterials(),
      ]);

      const selectedFolder = allFolders.find((item) => item.id === id);

      setFolder(selectedFolder ?? null);
      setMaterials(
        allMaterials.filter((material) => material.folder_id === id)
      );
    } catch (error) {
      console.error("Klasör yüklenemedi:", error);
      setFolder(null);
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadFolder();
    }, [loadFolder])
  );

  const openMaterial = (material: Material) => {
    router.push({
      pathname: "/(main)/material-detail" as any,
      params: { id: material.id },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View style={styles.headerInfo}>
          <Text style={styles.eyebrow}>LEARNING LIBRARY</Text>
          <Text style={styles.title} numberOfLines={1}>
            {folder?.name ?? "Klasör"}
          </Text>
          <Text style={styles.subtitle}>
            {materials.length} materyal
          </Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color={COLORS.gold}
          style={styles.loader}
        />
      ) : !folder ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Klasör bulunamadı</Text>
          <Text style={styles.emptyText}>
            Bu klasör silinmiş veya artık mevcut değil.
          </Text>
        </View>
      ) : (
        <FlatList
          data={materials}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <Pressable
              style={styles.materialCard}
              onPress={() => openMaterial(item)}
            >
              <View
                style={[
                  styles.fileIcon,
                  item.file_type === "pdf"
                    ? styles.pdfIcon
                    : styles.imageIcon,
                ]}
              >
                <Text style={styles.fileIconText}>
                  {item.file_type === "pdf" ? "PDF" : "IMG"}
                </Text>
              </View>

              <View style={styles.materialInfo}>
                <Text style={styles.fileName} numberOfLines={1}>
                  {item.file_name}
                </Text>
                <Text style={styles.fileMeta}>
                  {item.file_type === "pdf" ? "PDF dosyası" : "Görsel"} ·{" "}
                  {formatFileSize(item.file_size)}
                </Text>
                {item.description ? (
                  <Text style={styles.description} numberOfLines={1}>
                    {item.description}
                  </Text>
                ) : null}
              </View>

              <Text style={styles.arrow}>›</Text>
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>▰</Text>
              <Text style={styles.emptyTitle}>
                Bu klasörde henüz materyal yok
              </Text>
              <Text style={styles.emptyText}>
                Yeni materyal eklerken bu klasörü seçebilirsin.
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
    paddingBottom: 24,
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
    fontSize: 23,
    fontWeight: "800",
    marginTop: 3,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  list: {
    paddingBottom: 30,
    flexGrow: 1,
  },
  materialCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
    marginBottom: 10,
  },
  fileIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
  },
  pdfIcon: {
    backgroundColor: "#FCECE9",
  },
  imageIcon: {
    backgroundColor: "#EAF1FA",
  },
  fileIconText: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: "900",
  },
  materialInfo: {
    flex: 1,
    marginLeft: 12,
  },
  fileName: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800",
  },
  fileMeta: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 5,
  },
  description: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  arrow: {
    color: COLORS.textSecondary,
    fontSize: 25,
    marginLeft: 8,
  },
  loader: {
    marginTop: 40,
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
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 8,
  },
});

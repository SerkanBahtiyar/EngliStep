
import { useCallback, useMemo, useState } from "react";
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

import { COLORS } from "../../constants/colors";
import {
  getAllMaterials,
  getAllMaterialFolders,
  toggleMaterialFavorite,
} from "../../repositories/material.repository";

import type {
  Material,
  MaterialFolder,
} from "../../types/material";

type MaterialFilter = "all" | "pdf" | "image" | "favorite";

export default function MaterialsScreen() {
  const router = useRouter();

  const [materials, setMaterials] = useState<Material[]>([]);
  const [folders, setFolders] = useState<MaterialFolder[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<MaterialFilter>("all");
  const [loading, setLoading] = useState(true);

  const loadMaterials = useCallback(async () => {
    try {
      setLoading(true);

      const [materialResult, folderResult] = await Promise.all([
        getAllMaterials(),
        getAllMaterialFolders(),
      ]);

      setMaterials(materialResult);
      setFolders(folderResult);
    } catch (error) {
      console.error("Materyaller yüklenemedi:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMaterials();
    }, [loadMaterials])
  );

  const handleToggleFavorite = async (item: Material) => {
    try {
      await toggleMaterialFavorite(item.id);

      setMaterials((current) =>
        current.map((material) =>
          material.id === item.id
            ? {
                ...material,
                is_favorite:
                  material.is_favorite === 1 ? 0 : 1,
              }
            : material
        )
      );
    } catch (error) {
      console.error("Favori durumu değiştirilemedi:", error);
    }
  };

  const filteredMaterials = useMemo(() => {
    const query = search.toLocaleLowerCase("tr");

    return materials.filter((material) => {
      const matchesSearch =
        material.file_name.toLocaleLowerCase("tr").includes(query) ||
        (material.description ?? "")
          .toLocaleLowerCase("tr")
          .includes(query);

      if (!matchesSearch) return false;

      if (filter === "pdf") return material.file_type === "pdf";
      if (filter === "image") return material.file_type === "image";
      if (filter === "favorite") return material.is_favorite === 1;

      return true;
    });
  }, [materials, search, filter]);

  const pdfCount = materials.filter(
    (item) => item.file_type === "pdf"
  ).length;

  const imageCount = materials.filter(
    (item) => item.file_type === "image"
  ).length;

  const favoriteCount = materials.filter(
    (item) => item.is_favorite === 1
  ).length;

  const openMaterial = (item: Material) => {
    router.push({
      pathname: "/(main)/material-detail" as any,
      params: { id: item.id },
    });
  };

  const openFolder = (folder: MaterialFolder) => {
    router.push({
      pathname: "/(main)/material-folder" as any,
      params: { id: folder.id },
    });
  };

  const renderMaterial = ({ item }: { item: Material }) => (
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
        <Text style={styles.materialName} numberOfLines={1}>
          {item.file_name}
        </Text>

        <Text style={styles.materialMeta}>
          {item.file_type.toUpperCase()} •{" "}
          {(item.file_size / (1024 * 1024)).toFixed(2)} MB
        </Text>

        {item.description ? (
          <Text style={styles.materialDescription} numberOfLines={1}>
            {item.description}
          </Text>
        ) : null}
      </View>

      <Pressable
        style={styles.favoriteButton}
        onPress={() => handleToggleFavorite(item)}
        hitSlop={8}
      >
        <Text style={styles.favoriteIcon}>
          {item.is_favorite === 1 ? "★" : "☆"}
        </Text>
      </Pressable>

      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );

  const renderFilter = (
    value: MaterialFilter,
    label: string
  ) => (
    <Pressable
      key={value}
      style={[
        styles.filterButton,
        filter === value && styles.activeFilter,
      ]}
      onPress={() => setFilter(value)}
    >
      <Text
        style={[
          styles.filterText,
          filter === value && styles.activeFilterText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerInfo}>
          <Text style={styles.eyebrow}>MY LEARNING LIBRARY</Text>
          <Text style={styles.title}>Materyallerim</Text>
          <Text style={styles.subtitle}>
            Öğrenme kaynaklarını tek yerde düzenle.
          </Text>
        </View>

        <Pressable
          style={styles.addButton}
          onPress={() => router.push("/(main)/material-add" as any)}
        >
          <Text style={styles.addButtonText}>+</Text>
        </Pressable>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <View>
            <Text style={styles.summaryLabel}>KÜTÜPHANEM</Text>
            <Text style={styles.summaryTitle}>
              Öğrenme arşivin
            </Text>
          </View>

          <Text style={styles.summaryIcon}>▤</Text>
        </View>

        <View style={styles.summaryStats}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>
              {materials.length}
            </Text>
            <Text style={styles.summaryText}>Toplam</Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{pdfCount}</Text>
            <Text style={styles.summaryText}>PDF</Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{imageCount}</Text>
            <Text style={styles.summaryText}>Görsel</Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>
              {favoriteCount}
            </Text>
            <Text style={styles.summaryText}>Favori</Text>
          </View>
        </View>
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder="Materyallerinde ara..."
        placeholderTextColor={COLORS.textSecondary}
        value={search}
        onChangeText={setSearch}
      />

      <View style={styles.filterContainer}>
        {renderFilter("all", "Tümü")}
        {renderFilter("pdf", "PDF")}
        {renderFilter("image", "Görseller")}
        {renderFilter("favorite", "Favoriler")}
      </View>

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Klasörlerim</Text>
          <Text style={styles.sectionSubtitle}>
            {folders.length} klasör
          </Text>
        </View>

        <Pressable
          onPress={() =>
            router.push("/(main)/material-folders" as any)
          }
        >
          <Text style={styles.seeAll}>Tümünü gör ›</Text>
        </Pressable>
      </View>

      {folders.length > 0 ? (
        <FlatList
          horizontal
          style={styles.folderCarousel}
          data={folders}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.folderList}
          renderItem={({ item }) => (
            <Pressable
              style={styles.folderCard}
              onPress={() => openFolder(item)}
            >
              <View style={styles.folderIconContainer}>
                <Text style={styles.folderIcon}>▰</Text>
              </View>

              <View style={styles.folderInfo}>
                <Text style={styles.folderName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.folderMeta}>Klasörü aç</Text>
              </View>

              <Text style={styles.folderArrow}>›</Text>
            </Pressable>
          )}
        />
      ) : (
        <Pressable
          style={styles.emptyFolder}
          onPress={() =>
            router.push("/(main)/material-folders" as any)
          }
        >
          <Text style={styles.emptyFolderText}>
            + İlk klasörünü oluştur
          </Text>
        </Pressable>
      )}

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>
            {filter === "all"
              ? "Tüm Materyaller"
              : filter === "favorite"
                ? "Favori Materyaller"
                : filter === "pdf"
                  ? "PDF Materyalleri"
                  : "Görsel Materyalleri"}
          </Text>
          <Text style={styles.sectionSubtitle}>
            {filteredMaterials.length} materyal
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
          data={filteredMaterials}
          keyExtractor={(item) => item.id}
          renderItem={renderMaterial}
          contentContainerStyle={styles.materialList}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>▤</Text>
              <Text style={styles.emptyTitle}>
                {search
                  ? "Materyal bulunamadı"
                  : filter === "favorite"
                    ? "Henüz favori materyalin yok"
                    : "Henüz materyal eklemedin"}
              </Text>
              <Text style={styles.emptyText}>
                {search
                  ? "Farklı bir isimle aramayı dene."
                  : filter === "favorite"
                    ? "Materyallerinin yanındaki yıldız simgesine dokunarak favorilerine ekleyebilirsin."
                    : "PDF veya görsel ekleyerek öğrenme arşivini oluşturmaya başla."}
              </Text>

              {!search && filter === "all" && (
                <Pressable
                  style={styles.emptyButton}
                  onPress={() =>
                    router.push("/(main)/material-add" as any)
                  }
                >
                  <Text style={styles.emptyButtonText}>
                    Materyal ekle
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
    paddingTop: 12,
    paddingBottom: 20,
  },
  headerInfo: {
    flex: 1,
    minWidth: 0,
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
    flexShrink: 0,
    borderRadius: 16,
    backgroundColor: COLORS.navy,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },
  addButtonText: {
    color: COLORS.goldLight,
    fontSize: 30,
    marginTop: -3,
  },
  summaryCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  summaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    color: COLORS.gold,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 2,
  },
  summaryTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
    marginTop: 5,
  },
  summaryIcon: {
    color: COLORS.goldLight,
    fontSize: 27,
  },
  summaryStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 22,
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
  },
  summaryNumber: {
    color: COLORS.goldLight,
    fontSize: 23,
    fontWeight: "800",
  },
  summaryText: {
    color: "#B8C2D0",
    fontSize: 10,
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
    height: 32,
    backgroundColor: "#FFFFFF25",
  },
  searchInput: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: COLORS.text,
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  filterContainer: {
    flexDirection: "row",
    gap: 7,
    marginBottom: 18,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeFilter: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  filterText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: "600",
  },
  activeFilterText: {
    color: COLORS.goldLight,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "800",
  },
  sectionSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 3,
  },
  seeAll: {
    color: COLORS.gold,
    fontSize: 11,
    fontWeight: "700",
  },

  // Klasör listesi için sabit yükseklik
  folderCarousel: {
    height: 94,
    flexGrow: 0,
    flexShrink: 0,
    marginBottom: 8,
  },
  folderList: {
    alignItems: "center",
    gap: 10,
    paddingBottom: 6,
  },
  folderCard: {
    width: 190,
    height: 78,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  folderIconContainer: {
    width: 42,
    height: 42,
    flexShrink: 0,
    borderRadius: 11,
    backgroundColor: COLORS.surfaceSecondary,
    justifyContent: "center",
    alignItems: "center",
  },
  folderIcon: {
    color: COLORS.gold,
    fontSize: 22,
  },
  folderInfo: {
    flex: 1,
    minWidth: 0,
    marginLeft: 10,
  },
  folderName: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800",
  },
  folderMeta: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  folderArrow: {
    color: COLORS.textSecondary,
    fontSize: 22,
    marginLeft: 5,
  },
  emptyFolder: {
    height: 65,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 15,
    marginBottom: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyFolderText: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: "700",
  },
  materialList: {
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
    marginBottom: 9,
    gap: 11,
  },
  fileIcon: {
    width: 43,
    height: 48,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
  },
  pdfIcon: {
    backgroundColor: "#FCECE9",
  },
  imageIcon: {
    backgroundColor: "#EAF2FA",
  },
  fileIconText: {
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: "800",
  },
  materialInfo: {
    flex: 1,
    minWidth: 0,
  },
  materialName: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800",
  },
  materialMeta: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 5,
  },
  materialDescription: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  favoriteButton: {
    width: 32,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  favoriteIcon: {
    color: COLORS.gold,
    fontSize: 25,
  },
  arrow: {
    color: COLORS.textSecondary,
    fontSize: 23,
  },
  loader: {
    marginTop: 30,
  },
  empty: {
    alignItems: "center",
    paddingTop: 35,
    paddingHorizontal: 25,
  },
  emptyIcon: {
    color: COLORS.gold,
    fontSize: 38,
    marginBottom: 12,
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
  emptyButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 17,
  },
  emptyButtonText: {
    color: COLORS.goldLight,
    fontSize: 12,
    fontWeight: "700",
  },
});

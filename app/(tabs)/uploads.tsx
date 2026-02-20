import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Platform,
  Alert,
} from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as DocumentPicker from "expo-document-picker";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

function UploadItem({ item }: { item: any }) {
  const isCSV = item.fileType === "csv";
  const statusColor =
    item.status === "completed"
      ? Colors.secondary
      : item.status === "failed"
        ? Colors.danger
        : Colors.accent;

  return (
    <View style={styles.uploadCard}>
      <View
        style={[
          styles.fileIcon,
          { backgroundColor: isCSV ? `${Colors.secondary}15` : `${Colors.primary}15` },
        ]}
      >
        <Ionicons
          name={isCSV ? "document-text-outline" : "code-slash-outline"}
          size={22}
          color={isCSV ? Colors.secondary : Colors.primary}
        />
      </View>
      <View style={styles.uploadInfo}>
        <Text style={styles.uploadName} numberOfLines={1}>{item.filename}</Text>
        <Text style={styles.uploadMeta}>
          {item.recordCount} records
          {item.createdAt
            ? ` \u00B7 ${new Date(item.createdAt).toLocaleDateString()}`
            : ""}
        </Text>
      </View>
      <View
        style={[styles.uploadStatusBadge, { backgroundColor: `${statusColor}15` }]}
      >
        <Text style={[styles.uploadStatusText, { color: statusColor }]}>
          {item.status === "completed"
            ? "Done"
            : item.status === "failed"
              ? "Failed"
              : "Pending"}
        </Text>
      </View>
    </View>
  );
}

export default function UploadsScreen() {
  const { isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);

  const { data: uploads, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["uploads"],
    queryFn: () => api.getUploads(),
    enabled: isAuthenticated,
  });

  async function handleUpload() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "text/csv",
          "application/json",
          "text/plain",
          "application/vnd.ms-excel",
        ],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const file = result.assets[0];
      const ext = file.name?.split(".").pop()?.toLowerCase();

      if (ext !== "csv" && ext !== "json") {
        Alert.alert("Invalid File", "Please select a CSV or JSON file");
        return;
      }

      setUploading(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const formData = new FormData();
      formData.append("file", {
        uri: file.uri,
        name: file.name,
        type: file.mimeType || "application/octet-stream",
      } as any);

      await api.uploadFile(formData);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["uploads"] });
    } catch (e: any) {
      Alert.alert("Upload Failed", e.message || "Something went wrong");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setUploading(false);
    }
  }

  if (!isAuthenticated) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
        <View style={styles.emptyState}>
          <Ionicons name="log-in-outline" size={48} color={Colors.textTertiary} />
          <Text style={styles.emptyTitle}>Sign in Required</Text>
          <Text style={styles.emptyText}>Please sign in to upload data</Text>
          <Pressable
            style={({ pressed }) => [styles.ctaButton, pressed && { opacity: 0.85 }]}
            onPress={() => router.push("/(auth)/login")}
          >
            <Text style={styles.ctaButtonText}>Sign In</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === "web" ? 34 : 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
        }
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.screenTitle}>Data Uploads</Text>
            <Text style={styles.screenSubtitle}>Upload CSV or JSON files</Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.uploadArea,
            pressed && styles.cardPressed,
            uploading && styles.uploadAreaDisabled,
          ]}
          onPress={handleUpload}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator color={Colors.primary} size="large" />
          ) : (
            <>
              <View style={styles.uploadIconCircle}>
                <Ionicons name="cloud-upload-outline" size={32} color={Colors.primary} />
              </View>
              <Text style={styles.uploadAreaTitle}>Tap to Upload</Text>
              <Text style={styles.uploadAreaText}>
                CSV or JSON files up to 10MB
              </Text>
            </>
          )}
        </Pressable>

        {isLoading ? (
          <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
        ) : !uploads || uploads.length === 0 ? (
          <View style={styles.emptyList}>
            <Ionicons name="document-outline" size={40} color={Colors.textTertiary} />
            <Text style={styles.emptyListTitle}>No uploads yet</Text>
            <Text style={styles.emptyListText}>Upload your first file to get started</Text>
          </View>
        ) : (
          <View style={styles.uploadsList}>
            <Text style={styles.listTitle}>
              Recent Uploads ({uploads.length})
            </Text>
            {uploads.map((item: any) => (
              <UploadItem key={item.id} item={item} />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 20,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  screenTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 4,
  },
  screenSubtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  uploadArea: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: "dashed",
    marginBottom: 28,
    minHeight: 160,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  uploadAreaDisabled: {
    opacity: 0.6,
  },
  uploadIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: `${Colors.primary}12`,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  uploadAreaTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 4,
  },
  uploadAreaText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  uploadsList: {
    gap: 10,
  },
  listTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 4,
  },
  uploadCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  fileIcon: {
    width: 42,
    height: 42,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  uploadInfo: {
    flex: 1,
  },
  uploadName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 2,
  },
  uploadMeta: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  uploadStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  uploadStatusText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
  },
  ctaButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  ctaButtonText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  emptyList: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 8,
  },
  emptyListTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  emptyListText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
});

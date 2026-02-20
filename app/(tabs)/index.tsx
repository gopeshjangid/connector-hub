import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

function IntegrationCard({
  type,
  status,
  icon,
  iconColor,
  title,
  description,
}: {
  type: string;
  status: string;
  icon: React.ReactNode;
  iconColor: string;
  title: string;
  description: string;
}) {
  const isConnected = status === "connected";

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
      onPress={() => {
        if (type === "whatsapp") router.push("/integration/whatsapp");
        else router.push("/integration/google");
      }}
    >
      <View style={[styles.cardIconContainer, { backgroundColor: `${iconColor}15` }]}>
        {icon}
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardDescription}>{description}</Text>
      </View>
      <View
        style={[
          styles.statusBadge,
          { backgroundColor: isConnected ? `${Colors.secondary}15` : `${Colors.textTertiary}15` },
        ]}
      >
        <View
          style={[
            styles.statusDot,
            { backgroundColor: isConnected ? Colors.secondary : Colors.textTertiary },
          ]}
        />
        <Text
          style={[
            styles.statusText,
            { color: isConnected ? Colors.secondary : Colors.textSecondary },
          ]}
        >
          {isConnected ? "Connected" : "Not Connected"}
        </Text>
      </View>
    </Pressable>
  );
}

export default function DashboardScreen() {
  const { user, isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();

  const { data: integrations, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["integrations"],
    queryFn: () => api.getIntegrations(),
    enabled: isAuthenticated,
  });

  const { data: uploads } = useQuery({
    queryKey: ["uploads"],
    queryFn: () => api.getUploads(),
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
        <View style={styles.authPrompt}>
          <View style={styles.authIconContainer}>
            <Ionicons name="link" size={40} color={Colors.primary} />
          </View>
          <Text style={styles.authTitle}>ConnectHub</Text>
          <Text style={styles.authSubtitle}>
            Manage all your business integrations in one place
          </Text>
          <Pressable
            style={({ pressed }) => [styles.authButton, pressed && styles.buttonPressed]}
            onPress={() => router.push("/(auth)/login")}
          >
            <Text style={styles.authButtonText}>Get Started</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const whatsappIntegration = integrations?.find(
    (i: any) => i.type === "whatsapp"
  );
  const googleIntegration = integrations?.find(
    (i: any) => i.type === "google_business"
  );

  const connectedCount =
    integrations?.filter((i: any) => i.status === "connected").length || 0;
  const uploadCount = uploads?.length || 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === "web" ? 34 : 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
        }
      >
        <View style={styles.headerSection}>
          <Text style={styles.greeting}>
            Hello, {user?.name?.split(" ")[0]}
          </Text>
          <Text style={styles.headerSubtitle}>
            Here's your integration overview
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{connectedCount}</Text>
            <Text style={styles.statLabel}>Connected</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{2 - connectedCount}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{uploadCount}</Text>
            <Text style={styles.statLabel}>Uploads</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Integrations</Text>

        {isLoading ? (
          <ActivityIndicator color={Colors.primary} style={{ marginTop: 20 }} />
        ) : (
          <View style={styles.cardsContainer}>
            <IntegrationCard
              type="whatsapp"
              status={whatsappIntegration?.status || "disconnected"}
              icon={
                <MaterialCommunityIcons
                  name="whatsapp"
                  size={24}
                  color={Colors.whatsapp}
                />
              }
              iconColor={Colors.whatsapp}
              title="WhatsApp Business"
              description="Cloud API messaging"
            />
            <IntegrationCard
              type="google_business"
              status={googleIntegration?.status || "disconnected"}
              icon={
                <Ionicons
                  name="business-outline"
                  size={24}
                  color={Colors.google}
                />
              }
              iconColor={Colors.google}
              title="Google Business"
              description="Business profile management"
            />
          </View>
        )}

        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          <Pressable
            style={({ pressed }) => [styles.actionCard, pressed && styles.cardPressed]}
            onPress={() => router.push("/(tabs)/uploads")}
          >
            <Ionicons name="cloud-upload-outline" size={24} color={Colors.primary} />
            <Text style={styles.actionText}>Upload Data</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.actionCard, pressed && styles.cardPressed]}
            onPress={() => router.push("/(tabs)/integrations")}
          >
            <Ionicons name="settings-outline" size={24} color={Colors.primary} />
            <Text style={styles.actionText}>Manage</Text>
          </Pressable>
        </View>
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
  headerSection: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 28,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statNumber: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 14,
  },
  cardsContainer: {
    gap: 12,
    marginBottom: 28,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  cardIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  cardContent: {
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 2,
  },
  cardDescription: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 12,
  },
  actionCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.text,
  },
  authPrompt: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  authIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: `${Colors.primary}15`,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  authTitle: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 8,
  },
  authSubtitle: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 24,
  },
  authButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 48,
    paddingVertical: 16,
    borderRadius: 14,
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  authButtonText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});

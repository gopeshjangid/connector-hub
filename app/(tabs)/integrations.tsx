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

interface IntegrationItemProps {
  type: string;
  status: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  iconColor: string;
  onPress: () => void;
}

function IntegrationItem({
  status,
  title,
  description,
  icon,
  iconColor,
  onPress,
}: IntegrationItemProps) {
  const isConnected = status === "connected";

  return (
    <Pressable
      style={({ pressed }) => [styles.integrationCard, pressed && styles.cardPressed]}
      onPress={onPress}
    >
      <View style={[styles.integrationIcon, { backgroundColor: `${iconColor}15` }]}>
        {icon}
      </View>
      <View style={styles.integrationInfo}>
        <Text style={styles.integrationTitle}>{title}</Text>
        <Text style={styles.integrationDesc}>{description}</Text>
        <View style={styles.statusRow}>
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
      </View>
      <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
    </Pressable>
  );
}

export default function IntegrationsScreen() {
  const { isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();

  const { data: integrations, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["integrations"],
    queryFn: () => api.getIntegrations(),
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
        <View style={styles.emptyState}>
          <Ionicons name="log-in-outline" size={48} color={Colors.textTertiary} />
          <Text style={styles.emptyTitle}>Sign in Required</Text>
          <Text style={styles.emptyText}>Please sign in to manage integrations</Text>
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

  const whatsapp = integrations?.find((i: any) => i.type === "whatsapp");
  const google = integrations?.find((i: any) => i.type === "google_business");

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === "web" ? 34 : 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
        }
      >
        <Text style={styles.screenTitle}>Integrations</Text>
        <Text style={styles.screenSubtitle}>Connect your business services</Text>

        {isLoading ? (
          <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <View style={styles.list}>
            <IntegrationItem
              type="whatsapp"
              status={whatsapp?.status || "disconnected"}
              title="WhatsApp Business"
              description="Send messages via Cloud API, manage phone numbers and business accounts"
              icon={<MaterialCommunityIcons name="whatsapp" size={26} color={Colors.whatsapp} />}
              iconColor={Colors.whatsapp}
              onPress={() => router.push("/integration/whatsapp")}
            />
            <IntegrationItem
              type="google_business"
              status={google?.status || "disconnected"}
              title="Google Business Profile"
              description="Manage your Google Business listing and fetch profile details"
              icon={<Ionicons name="business-outline" size={26} color={Colors.google} />}
              iconColor={Colors.google}
              onPress={() => router.push("/integration/google")}
            />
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
    marginBottom: 24,
  },
  list: {
    gap: 12,
  },
  integrationCard: {
    flexDirection: "row",
    alignItems: "center",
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
  integrationIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  integrationInfo: {
    flex: 1,
  },
  integrationTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 2,
  },
  integrationDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginBottom: 6,
    lineHeight: 18,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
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
});

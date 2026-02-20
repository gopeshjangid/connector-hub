import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

export default function GoogleScreen() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [accessToken, setAccessToken] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const { data: integrations } = useQuery({
    queryKey: ["integrations"],
    queryFn: () => api.getIntegrations(),
    enabled: isAuthenticated,
  });

  const google = integrations?.find((i: any) => i.type === "google_business");
  const isConnected = google?.status === "connected";
  const config = google?.config as any;

  async function handleConnect() {
    if (!accessToken.trim()) {
      Alert.alert("Missing Field", "Please enter your Google access token");
      return;
    }
    setConnecting(true);
    try {
      await api.connectGoogle(accessToken.trim());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
      setAccessToken("");
      Alert.alert(
        "Connected",
        "Google Business Profile connected successfully"
      );
    } catch (e: any) {
      Alert.alert("Error", e.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    Alert.alert(
      "Disconnect Google",
      "Are you sure you want to disconnect Google Business Profile?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Disconnect",
          style: "destructive",
          onPress: async () => {
            setDisconnecting(true);
            try {
              await api.disconnectIntegration("google_business");
              queryClient.invalidateQueries({ queryKey: ["integrations"] });
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            } catch (e: any) {
              Alert.alert("Error", e.message);
            } finally {
              setDisconnecting(false);
            }
          },
        },
      ]
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerCard}>
          <View style={styles.headerIconContainer}>
            <Ionicons name="business" size={32} color={Colors.google} />
          </View>
          <Text style={styles.headerTitle}>Google Business</Text>
          <Text style={styles.headerDesc}>
            Connect your Google Business Profile to manage your business listing
          </Text>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: isConnected
                  ? `${Colors.secondary}15`
                  : `${Colors.textTertiary}15`,
              },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isConnected
                    ? Colors.secondary
                    : Colors.textTertiary,
                },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                {
                  color: isConnected ? Colors.secondary : Colors.textSecondary,
                },
              ]}
            >
              {isConnected ? "Connected" : "Not Connected"}
            </Text>
          </View>
        </View>

        {isConnected && config?.profileData && (
          <View style={styles.profileCard}>
            <Text style={styles.profileTitle}>Profile Data</Text>
            <Text style={styles.profileValue}>
              {JSON.stringify(config.profileData, null, 2)}
            </Text>
          </View>
        )}

        {isConnected && !config?.profileData && (
          <View style={styles.infoCard}>
            <Ionicons name="checkmark-circle" size={24} color={Colors.secondary} />
            <Text style={styles.infoText}>
              Google Business Profile is connected. Profile data will appear
              here when available from the Google API.
            </Text>
          </View>
        )}

        {!isConnected && (
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Connect Google Business</Text>
            <Text style={styles.helpText}>
              Enter your Google OAuth 2.0 access token to connect your business
              profile. You can generate one from the Google Cloud Console.
            </Text>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Access Token</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Paste your Google access token here"
                placeholderTextColor={Colors.textTertiary}
                value={accessToken}
                onChangeText={setAccessToken}
                multiline
                numberOfLines={3}
                autoCapitalize="none"
              />
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.connectButton,
                pressed && { opacity: 0.85 },
                connecting && { opacity: 0.6 },
              ]}
              onPress={handleConnect}
              disabled={connecting}
            >
              {connecting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.connectButtonText}>Connect</Text>
              )}
            </Pressable>
          </View>
        )}

        {isConnected && (
          <Pressable
            style={({ pressed }) => [
              styles.disconnectButton,
              pressed && { opacity: 0.85 },
            ]}
            onPress={handleDisconnect}
            disabled={disconnecting}
          >
            {disconnecting ? (
              <ActivityIndicator color={Colors.danger} />
            ) : (
              <>
                <Ionicons
                  name="unlink-outline"
                  size={18}
                  color={Colors.danger}
                />
                <Text style={styles.disconnectText}>Disconnect</Text>
              </>
            )}
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  headerCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  headerIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: `${Colors.google}15`,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 6,
  },
  headerDesc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 14,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  profileCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  profileTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 8,
  },
  profileValue: {
    fontSize: 13,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  infoCard: {
    flexDirection: "row",
    backgroundColor: `${Colors.secondary}10`,
    borderRadius: 14,
    padding: 16,
    gap: 12,
    alignItems: "flex-start",
    marginBottom: 16,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
    lineHeight: 20,
  },
  formSection: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 8,
  },
  helpText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  connectButton: {
    backgroundColor: Colors.google,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  connectButtonText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  disconnectButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: `${Colors.danger}10`,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  disconnectText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.danger,
  },
});

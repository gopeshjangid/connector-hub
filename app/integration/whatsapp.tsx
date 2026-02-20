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
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

export default function WhatsAppScreen() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [accessToken, setAccessToken] = useState("");
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [businessAccountId, setBusinessAccountId] = useState("");
  const [testTo, setTestTo] = useState("");
  const [testMessage, setTestMessage] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [sending, setSending] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const { data: integrations } = useQuery({
    queryKey: ["integrations"],
    queryFn: () => api.getIntegrations(),
    enabled: isAuthenticated,
  });

  const whatsapp = integrations?.find((i: any) => i.type === "whatsapp");
  const isConnected = whatsapp?.status === "connected";
  const config = whatsapp?.config as any;

  async function handleConnect() {
    if (!accessToken.trim() || !phoneNumberId.trim() || !businessAccountId.trim()) {
      Alert.alert("Missing Fields", "Please fill in all required fields");
      return;
    }
    setConnecting(true);
    try {
      await api.connectWhatsApp(
        accessToken.trim(),
        phoneNumberId.trim(),
        businessAccountId.trim()
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
      setAccessToken("");
      setPhoneNumberId("");
      setBusinessAccountId("");
      Alert.alert("Connected", "WhatsApp Business API connected successfully");
    } catch (e: any) {
      Alert.alert("Error", e.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setConnecting(false);
    }
  }

  async function handleSendTest() {
    if (!testTo.trim() || !testMessage.trim()) {
      Alert.alert("Missing Fields", "Please enter recipient and message");
      return;
    }
    setSending(true);
    try {
      await api.sendTestMessage(testTo.trim(), testMessage.trim());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Sent", "Test message sent successfully");
      setTestTo("");
      setTestMessage("");
    } catch (e: any) {
      Alert.alert("Error", e.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSending(false);
    }
  }

  async function handleDisconnect() {
    Alert.alert(
      "Disconnect WhatsApp",
      "Are you sure you want to disconnect WhatsApp?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Disconnect",
          style: "destructive",
          onPress: async () => {
            setDisconnecting(true);
            try {
              await api.disconnectIntegration("whatsapp");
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
            <MaterialCommunityIcons name="whatsapp" size={32} color={Colors.whatsapp} />
          </View>
          <Text style={styles.headerTitle}>WhatsApp Business</Text>
          <Text style={styles.headerDesc}>
            Connect your WhatsApp Business Cloud API to send and manage messages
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

        {isConnected && config && (
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Phone Number ID</Text>
            <Text style={styles.infoValue}>{config.phoneNumberId}</Text>
            <Text style={styles.infoLabel}>Business Account ID</Text>
            <Text style={styles.infoValue}>{config.businessAccountId}</Text>
          </View>
        )}

        {!isConnected && (
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Connect WhatsApp</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Access Token</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your access token"
                placeholderTextColor={Colors.textTertiary}
                value={accessToken}
                onChangeText={setAccessToken}
                secureTextEntry
                autoCapitalize="none"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone Number ID</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 123456789012345"
                placeholderTextColor={Colors.textTertiary}
                value={phoneNumberId}
                onChangeText={setPhoneNumberId}
                autoCapitalize="none"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Business Account ID</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 123456789012345"
                placeholderTextColor={Colors.textTertiary}
                value={businessAccountId}
                onChangeText={setBusinessAccountId}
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
          <>
            <View style={styles.formSection}>
              <Text style={styles.sectionTitle}>Send Test Message</Text>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Recipient Phone</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. +1234567890"
                  placeholderTextColor={Colors.textTertiary}
                  value={testTo}
                  onChangeText={setTestTo}
                  keyboardType="phone-pad"
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Message</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Type your test message..."
                  placeholderTextColor={Colors.textTertiary}
                  value={testMessage}
                  onChangeText={setTestMessage}
                  multiline
                  numberOfLines={3}
                />
              </View>
              <Pressable
                style={({ pressed }) => [
                  styles.sendButton,
                  pressed && { opacity: 0.85 },
                  sending && { opacity: 0.6 },
                ]}
                onPress={handleSendTest}
                disabled={sending}
              >
                {sending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="send" size={18} color="#fff" />
                    <Text style={styles.sendButtonText}>Send Test</Text>
                  </>
                )}
              </Pressable>
            </View>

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
                  <Ionicons name="unlink-outline" size={18} color={Colors.danger} />
                  <Text style={styles.disconnectText}>Disconnect</Text>
                </>
              )}
            </Pressable>
          </>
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
    backgroundColor: `${Colors.whatsapp}15`,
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
  infoCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  infoLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
    marginBottom: 2,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
    marginBottom: 12,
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
    backgroundColor: Colors.whatsapp,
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
  sendButton: {
    backgroundColor: Colors.primary,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  sendButtonText: {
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

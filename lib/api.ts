import { fetch } from "expo/fetch";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

function getApiUrl(): string {
  let host = process.env.EXPO_PUBLIC_DOMAIN;
  if (!host) {
    throw new Error("EXPO_PUBLIC_DOMAIN is not set");
  }
  return `https://${host}`;
}

async function getToken(): Promise<string | null> {
  if (Platform.OS === "web") {
    return AsyncStorage.getItem("auth_token");
  }
  return SecureStore.getItemAsync("auth_token");
}

async function setToken(token: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem("auth_token", token);
  } else {
    await SecureStore.setItemAsync("auth_token", token);
  }
}

async function setRefreshToken(token: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem("refresh_token", token);
  } else {
    await SecureStore.setItemAsync("refresh_token", token);
  }
}

async function getRefreshToken(): Promise<string | null> {
  if (Platform.OS === "web") {
    return AsyncStorage.getItem("refresh_token");
  }
  return SecureStore.getItemAsync("refresh_token");
}

async function clearTokens(): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.multiRemove(["auth_token", "refresh_token"]);
  } else {
    await SecureStore.deleteItemAsync("auth_token");
    await SecureStore.deleteItemAsync("refresh_token");
  }
}

async function apiRequest(
  method: string,
  path: string,
  data?: unknown,
  isFormData?: boolean
): Promise<Response> {
  const baseUrl = getApiUrl();
  const token = await getToken();

  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (!isFormData && data) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: isFormData ? (data as any) : data ? JSON.stringify(data) : undefined,
  });

  return res;
}

export const api = {
  getToken,
  setToken,
  setRefreshToken,
  getRefreshToken,
  clearTokens,

  async register(email: string, password: string, name: string) {
    const res = await apiRequest("POST", "/api/auth/register", {
      email,
      password,
      name,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Registration failed");
    await setToken(json.token);
    await setRefreshToken(json.refreshToken);
    return json;
  },

  async login(email: string, password: string) {
    const res = await apiRequest("POST", "/api/auth/login", {
      email,
      password,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Login failed");
    await setToken(json.token);
    await setRefreshToken(json.refreshToken);
    return json;
  },

  async getMe() {
    const res = await apiRequest("GET", "/api/auth/me");
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Failed to get user");
    return json;
  },

  async logout() {
    await clearTokens();
  },

  async getIntegrations() {
    const res = await apiRequest("GET", "/api/integrations");
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Failed to get integrations");
    return json;
  },

  async connectWhatsApp(
    accessToken: string,
    phoneNumberId: string,
    businessAccountId: string
  ) {
    const res = await apiRequest("POST", "/api/integrations/whatsapp/connect", {
      accessToken,
      phoneNumberId,
      businessAccountId,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Failed to connect WhatsApp");
    return json;
  },

  async sendTestMessage(to: string, message: string) {
    const res = await apiRequest(
      "POST",
      "/api/integrations/whatsapp/test-message",
      { to, message }
    );
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Failed to send message");
    return json;
  },

  async connectGoogle(accessToken: string) {
    const res = await apiRequest("POST", "/api/integrations/google/connect", {
      accessToken,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Failed to connect Google");
    return json;
  },

  async getGoogleProfile() {
    const res = await apiRequest("GET", "/api/integrations/google/profile");
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Failed to get profile");
    return json;
  },

  async disconnectIntegration(type: string) {
    const res = await apiRequest("DELETE", `/api/integrations/${type}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Failed to disconnect");
    return json;
  },

  async uploadFile(formData: FormData) {
    const res = await apiRequest("POST", "/api/uploads", formData, true);
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Upload failed");
    return json;
  },

  async getUploads() {
    const res = await apiRequest("GET", "/api/uploads");
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Failed to get uploads");
    return json;
  },
};

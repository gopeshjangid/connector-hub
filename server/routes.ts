import type { Express } from "express";
import { createServer, type Server } from "node:http";
import multer from "multer";
import { authMiddleware } from "./middleware/auth";
import { register, login, refreshTokenHandler, getMe } from "./controllers/auth";
import {
  getIntegrations,
  connectWhatsApp,
  sendTestMessage,
  connectGoogle,
  getGoogleProfile,
  disconnectIntegration,
} from "./controllers/integrations";
import { uploadFile, getUploads } from "./controllers/uploads";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/auth/register", register as any);
  app.post("/api/auth/login", login as any);
  app.post("/api/auth/refresh", refreshTokenHandler as any);
  app.get("/api/auth/me", authMiddleware as any, getMe as any);

  app.get("/api/integrations", authMiddleware as any, getIntegrations as any);
  app.post("/api/integrations/whatsapp/connect", authMiddleware as any, connectWhatsApp as any);
  app.post("/api/integrations/whatsapp/test-message", authMiddleware as any, sendTestMessage as any);
  app.post("/api/integrations/google/connect", authMiddleware as any, connectGoogle as any);
  app.get("/api/integrations/google/profile", authMiddleware as any, getGoogleProfile as any);
  app.delete("/api/integrations/:type", authMiddleware as any, disconnectIntegration as any);

  app.post("/api/uploads", authMiddleware as any, upload.single("file"), uploadFile as any);
  app.get("/api/uploads", authMiddleware as any, getUploads as any);

  const httpServer = createServer(app);
  return httpServer;
}

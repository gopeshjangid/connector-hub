import type { Response } from "express";
import { storage } from "../storage";
import type { AuthRequest } from "../middleware/auth";

export async function getIntegrations(req: AuthRequest, res: Response) {
  try {
    const integrations = await storage.getIntegrations(req.userId!);

    const allTypes = ["whatsapp", "google_business"];
    const result = allTypes.map((type) => {
      const existing = integrations.find((i) => i.type === type);
      return existing || {
        id: null,
        type,
        status: "disconnected",
        config: null,
        createdAt: null,
        updatedAt: null,
      };
    });

    return res.json(result);
  } catch (error) {
    console.error("Get integrations error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function connectWhatsApp(req: AuthRequest, res: Response) {
  try {
    const { accessToken, phoneNumberId, businessAccountId } = req.body;

    if (!accessToken || !phoneNumberId || !businessAccountId) {
      return res.status(400).json({
        message: "Access token, phone number ID, and business account ID are required",
      });
    }

    const integration = await storage.upsertIntegration(
      req.userId!,
      "whatsapp",
      {
        accessToken,
        status: "connected",
        config: { phoneNumberId, businessAccountId },
      }
    );

    return res.json({
      message: "WhatsApp connected successfully",
      integration: {
        id: integration.id,
        type: integration.type,
        status: integration.status,
        config: integration.config,
      },
    });
  } catch (error) {
    console.error("Connect WhatsApp error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function sendTestMessage(req: AuthRequest, res: Response) {
  try {
    const integration = await storage.getIntegration(req.userId!, "whatsapp");
    if (!integration || integration.status !== "connected") {
      return res.status(400).json({ message: "WhatsApp not connected" });
    }

    const { to, message } = req.body;
    if (!to || !message) {
      return res.status(400).json({ message: "Recipient and message are required" });
    }

    const config = integration.config as {
      phoneNumberId: string;
      businessAccountId: string;
    };

    try {
      const response = await fetch(
        `https://graph.facebook.com/v18.0/${config.phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${integration.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to,
            type: "text",
            text: { body: message },
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return res.status(400).json({
          message: "Failed to send message",
          error: data,
        });
      }

      return res.json({
        message: "Test message sent successfully",
        data,
      });
    } catch (apiError) {
      return res.status(502).json({
        message: "Failed to reach WhatsApp API. Check your access token and configuration.",
      });
    }
  } catch (error) {
    console.error("Send test message error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function connectGoogle(req: AuthRequest, res: Response) {
  try {
    const { accessToken } = req.body;

    if (!accessToken) {
      return res.status(400).json({ message: "Access token is required" });
    }

    let profileData = null;
    try {
      const response = await fetch(
        "https://mybusinessbusinessinformation.googleapis.com/v1/accounts",
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (response.ok) {
        profileData = await response.json();
      }
    } catch {
      // profile fetch optional
    }

    const integration = await storage.upsertIntegration(
      req.userId!,
      "google_business",
      {
        accessToken,
        status: "connected",
        config: { profileData },
      }
    );

    return res.json({
      message: "Google Business Profile connected successfully",
      integration: {
        id: integration.id,
        type: integration.type,
        status: integration.status,
        config: integration.config,
      },
    });
  } catch (error) {
    console.error("Connect Google error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function getGoogleProfile(req: AuthRequest, res: Response) {
  try {
    const integration = await storage.getIntegration(
      req.userId!,
      "google_business"
    );
    if (!integration || integration.status !== "connected") {
      return res.status(400).json({ message: "Google Business not connected" });
    }

    return res.json({
      integration: {
        id: integration.id,
        type: integration.type,
        status: integration.status,
        config: integration.config,
      },
    });
  } catch (error) {
    console.error("Get Google profile error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function disconnectIntegration(req: AuthRequest, res: Response) {
  try {
    const { type } = req.params;
    if (!["whatsapp", "google_business"].includes(type)) {
      return res.status(400).json({ message: "Invalid integration type" });
    }

    await storage.deleteIntegration(req.userId!, type);
    return res.json({ message: `${type} disconnected successfully` });
  } catch (error) {
    console.error("Disconnect error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

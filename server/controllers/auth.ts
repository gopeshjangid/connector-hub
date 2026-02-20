import type { Response } from "express";
import bcrypt from "bcryptjs";
import { storage } from "../storage";
import { registerSchema, loginSchema } from "@shared/schema";
import {
  generateToken,
  generateRefreshToken,
  verifyToken,
  type AuthRequest,
} from "../middleware/auth";
import { fromZodError } from "zod-validation-error";

export async function register(req: AuthRequest, res: Response) {
  try {
    const result = registerSchema.safeParse(req.body);
    if (!result.success) {
      return res
        .status(400)
        .json({ message: fromZodError(result.error).message });
    }

    const { email, password, name } = result.data;

    const existingUser = await storage.getUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await storage.createUser({
      email,
      password: hashedPassword,
      name,
    });

    const token = generateToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    return res.status(201).json({
      user: { id: user.id, email: user.email, name: user.name },
      token,
      refreshToken,
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function login(req: AuthRequest, res: Response) {
  try {
    const result = loginSchema.safeParse(req.body);
    if (!result.success) {
      return res
        .status(400)
        .json({ message: fromZodError(result.error).message });
    }

    const { email, password } = result.data;

    const user = await storage.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = generateToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    return res.json({
      user: { id: user.id, email: user.email, name: user.name },
      token,
      refreshToken,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function refreshTokenHandler(req: AuthRequest, res: Response) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token required" });
    }

    const decoded = verifyToken(refreshToken);
    if (!decoded) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    const user = await storage.getUser(decoded.userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    const newToken = generateToken(user.id);
    const newRefreshToken = generateRefreshToken(user.id);

    return res.json({
      token: newToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    console.error("Refresh error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function getMe(req: AuthRequest, res: Response) {
  try {
    const user = await storage.getUser(req.userId!);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.json({
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (error) {
    console.error("GetMe error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

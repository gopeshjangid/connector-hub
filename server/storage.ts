import { eq, and } from "drizzle-orm";
import { db } from "./db";
import {
  users,
  integrations,
  uploads,
  type User,
  type InsertUser,
  type Integration,
  type Upload,
} from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getIntegrations(userId: string): Promise<Integration[]>;
  getIntegration(userId: string, type: string): Promise<Integration | undefined>;
  upsertIntegration(
    userId: string,
    type: string,
    data: Partial<Integration>
  ): Promise<Integration>;
  deleteIntegration(userId: string, type: string): Promise<void>;
  createUpload(data: {
    userId: string;
    filename: string;
    fileType: string;
    recordCount: number;
    status: string;
    data: unknown;
    errors: unknown;
  }): Promise<Upload>;
  getUploads(userId: string): Promise<Upload[]>;
}

class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getIntegrations(userId: string): Promise<Integration[]> {
    return db
      .select()
      .from(integrations)
      .where(eq(integrations.userId, userId));
  }

  async getIntegration(
    userId: string,
    type: string
  ): Promise<Integration | undefined> {
    const [integration] = await db
      .select()
      .from(integrations)
      .where(
        and(eq(integrations.userId, userId), eq(integrations.type, type))
      );
    return integration;
  }

  async upsertIntegration(
    userId: string,
    type: string,
    data: Partial<Integration>
  ): Promise<Integration> {
    const existing = await this.getIntegration(userId, type);
    if (existing) {
      const [updated] = await db
        .update(integrations)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(integrations.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db
      .insert(integrations)
      .values({
        userId,
        type,
        status: "disconnected",
        ...data,
      })
      .returning();
    return created;
  }

  async deleteIntegration(userId: string, type: string): Promise<void> {
    await db
      .delete(integrations)
      .where(
        and(eq(integrations.userId, userId), eq(integrations.type, type))
      );
  }

  async createUpload(data: {
    userId: string;
    filename: string;
    fileType: string;
    recordCount: number;
    status: string;
    data: unknown;
    errors: unknown;
  }): Promise<Upload> {
    const [upload] = await db.insert(uploads).values(data).returning();
    return upload;
  }

  async getUploads(userId: string): Promise<Upload[]> {
    return db.select().from(uploads).where(eq(uploads.userId, userId));
  }
}

export const storage = new DatabaseStorage();

import type { Response } from "express";
import { parse } from "csv-parse/sync";
import { storage } from "../storage";
import type { AuthRequest } from "../middleware/auth";

export async function uploadFile(req: AuthRequest, res: Response) {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const filename = file.originalname;
    const ext = filename.split(".").pop()?.toLowerCase();

    if (!ext || !["csv", "json"].includes(ext)) {
      return res.status(400).json({
        message: "Only CSV and JSON files are supported",
      });
    }

    const content = file.buffer.toString("utf-8");
    let records: unknown[] = [];
    let errors: string[] = [];

    if (ext === "csv") {
      try {
        records = parse(content, {
          columns: true,
          skip_empty_lines: true,
          trim: true,
        });
      } catch (e: any) {
        errors.push(`CSV parsing error: ${e.message}`);
      }
    } else if (ext === "json") {
      try {
        const parsed = JSON.parse(content);
        if (Array.isArray(parsed)) {
          records = parsed;
        } else if (typeof parsed === "object" && parsed !== null) {
          records = [parsed];
        } else {
          errors.push("JSON must be an array or object");
        }
      } catch (e: any) {
        errors.push(`JSON parsing error: ${e.message}`);
      }
    }

    const status =
      errors.length > 0
        ? "failed"
        : records.length > 0
          ? "completed"
          : "empty";

    const upload = await storage.createUpload({
      userId: req.userId!,
      filename,
      fileType: ext,
      recordCount: records.length,
      status,
      data: records,
      errors: errors.length > 0 ? errors : null,
    });

    return res.status(201).json({
      id: upload.id,
      filename: upload.filename,
      fileType: upload.fileType,
      recordCount: upload.recordCount,
      status: upload.status,
      errors: upload.errors,
      createdAt: upload.createdAt,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function getUploads(req: AuthRequest, res: Response) {
  try {
    const uploads = await storage.getUploads(req.userId!);
    return res.json(
      uploads.map((u) => ({
        id: u.id,
        filename: u.filename,
        fileType: u.fileType,
        recordCount: u.recordCount,
        status: u.status,
        errors: u.errors,
        createdAt: u.createdAt,
      }))
    );
  } catch (error) {
    console.error("Get uploads error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

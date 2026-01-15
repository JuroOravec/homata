import fs from "fs/promises";
import path from "path";

import type { StorageProvider } from "./index";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";

export class LocalStorage implements StorageProvider {
  private baseDir: string;

  constructor() {
    this.baseDir = path.resolve(process.cwd(), UPLOAD_DIR);
  }

  private async ensureDir(filePath: string): Promise<void> {
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });
  }

  async upload(
    file: Buffer,
    filePath: string,
    _mimeType: string
  ): Promise<string> {
    const fullPath = path.join(this.baseDir, filePath);
    await this.ensureDir(fullPath);
    await fs.writeFile(fullPath, file);
    return filePath;
  }

  async download(filePath: string): Promise<Buffer> {
    const fullPath = path.join(this.baseDir, filePath);
    return fs.readFile(fullPath);
  }

  async delete(filePath: string): Promise<void> {
    const fullPath = path.join(this.baseDir, filePath);
    try {
      await fs.unlink(fullPath);
    } catch (error) {
      // Ignore if file doesn't exist
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw error;
      }
    }
  }

  getUrl(filePath: string): string {
    // For local storage, we serve files through an API route
    return `/api/documents/file/${encodeURIComponent(filePath)}`;
  }

  async exists(filePath: string): Promise<boolean> {
    const fullPath = path.join(this.baseDir, filePath);
    try {
      await fs.access(fullPath);
      return true;
    } catch {
      return false;
    }
  }
}

import { LocalStorage } from "./local-storage";

// Storage provider interface - can be swapped for S3 later
export interface StorageProvider {
  upload(file: Buffer, path: string, mimeType: string): Promise<string>;
  download(path: string): Promise<Buffer>;
  delete(path: string): Promise<void>;
  getUrl(path: string): string;
  exists(path: string): Promise<boolean>;
}

// Export the active storage provider
// To switch to S3, import and instantiate S3Storage instead
export const storage: StorageProvider = new LocalStorage();

import fs from 'fs/promises';
import path from 'path';

import { env } from '../../config/app.config';
import { StorageProvider, UploadOptions, UploadResult } from './StorageProvider';

/**
 * Local filesystem storage provider.
 * Files are stored in STORAGE_LOCAL_BASE_PATH directory.
 * Use this for development and single-server deployments.
 */
export class LocalStorageProvider implements StorageProvider {
  private readonly basePath: string;
  private readonly baseUrl: string;

  constructor() {
    this.basePath = env.STORAGE_LOCAL_BASE_PATH;
    this.baseUrl = `http://localhost:${env.PORT}/uploads`;
  }

  async upload(options: UploadOptions): Promise<UploadResult> {
    const folder = options.folder ?? 'general';
    const ext = path.extname(options.fileName);
    const timestamp = Date.now();
    const uniqueName = `${timestamp}-${Math.random().toString(36).substring(2)}${ext}`;
    const key = `${folder}/${uniqueName}`;
    const fullPath = path.join(this.basePath, key);

    // Ensure directory exists
    await fs.mkdir(path.dirname(fullPath), { recursive: true });

    // Write file
    await fs.writeFile(fullPath, options.buffer);

    return {
      key,
      url: this.getPublicUrl(key),
      size: options.buffer.length,
      mimeType: options.mimeType,
      provider: 'local',
    };
  }

  async delete(key: string): Promise<void> {
    const fullPath = path.join(this.basePath, key);
    try {
      await fs.unlink(fullPath);
    } catch (error) {
      // File may not exist, silently ignore
    }
  }

  async getSignedUrl(key: string, _expiresInSeconds?: number): Promise<string> {
    // Local storage doesn't support signed URLs — return public URL
    return Promise.resolve(this.getPublicUrl(key));
  }

  getPublicUrl(key: string): string {
    return `${this.baseUrl}/${key}`;
  }
}

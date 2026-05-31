/**
 * StorageProvider — Abstract interface for file storage.
 * Implementations: LocalStorageProvider, S3StorageProvider.
 * Swap providers by changing STORAGE_PROVIDER env var.
 */
export interface UploadResult {
  key: string;       // Storage key (path or S3 object key)
  url: string;       // Publicly accessible URL or signed URL
  size: number;      // File size in bytes
  mimeType: string;
  provider: 'local' | 's3';
}

export interface UploadOptions {
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  folder?: string;
  makePublic?: boolean;
}

export interface StorageProvider {
  /**
   * Upload a file to storage.
   */
  upload(options: UploadOptions): Promise<UploadResult>;

  /**
   * Delete a file from storage by its key.
   */
  delete(key: string): Promise<void>;

  /**
   * Generate a pre-signed URL for temporary access to a private file.
   */
  getSignedUrl(key: string, expiresInSeconds?: number): Promise<string>;

  /**
   * Get the public URL for a stored file.
   */
  getPublicUrl(key: string): string;
}

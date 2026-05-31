import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import path from 'path';

import { env } from '../../config/app.config';
import { StorageProvider, UploadOptions, UploadResult } from './StorageProvider';

/**
 * Amazon S3 storage provider.
 * Use for production multi-server deployments.
 * Set STORAGE_PROVIDER=s3 and configure AWS credentials in .env.
 */
export class S3StorageProvider implements StorageProvider {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly region: string;

  constructor() {
    this.region = env.AWS_REGION;
    this.bucket = env.AWS_S3_BUCKET;
    this.client = new S3Client({
      region: this.region,
      credentials: {
        accessKeyId: env.AWS_ACCESS_KEY_ID,
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }

  async upload(options: UploadOptions): Promise<UploadResult> {
    const folder = options.folder ?? 'general';
    const ext = path.extname(options.fileName);
    const timestamp = Date.now();
    const uniqueName = `${timestamp}-${Math.random().toString(36).substring(2)}${ext}`;
    const key = `${folder}/${uniqueName}`;

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: options.buffer,
        ContentType: options.mimeType,
        ContentLength: options.buffer.length,
        ...(options.makePublic && { ACL: 'public-read' }),
      }),
    );

    return {
      key,
      url: options.makePublic ? this.getPublicUrl(key) : await this.getSignedUrl(key),
      size: options.buffer.length,
      mimeType: options.mimeType,
      provider: 's3',
    };
  }

  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }

  async getSignedUrl(key: string, expiresInSeconds = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });
    return getSignedUrl(this.client, command, { expiresIn: expiresInSeconds });
  }

  getPublicUrl(key: string): string {
    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;
  }
}

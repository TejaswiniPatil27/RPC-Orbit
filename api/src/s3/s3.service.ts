import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class S3Service {
  private readonly logger = new Logger(S3Service.name);
  private readonly client: S3Client | null;
  private readonly bucket: string;

  constructor(private readonly config: ConfigService) {
    const region = this.config.get<string>('AWS_REGION') || 'ap-south-1';
    const accessKeyId = this.config.get<string>('AWS_ACCESS_KEY_ID');
    const secretAccessKey = this.config.get<string>('AWS_SECRET_ACCESS_KEY');
    this.bucket = this.config.get<string>('AWS_S3_BUCKET') || 'rpc-orbit-documents';

    if (accessKeyId && secretAccessKey && !accessKeyId.startsWith('your_')) {
      this.client = new S3Client({
        region,
        credentials: { accessKeyId, secretAccessKey },
      });
    } else {
      this.client = null;
      this.logger.warn('AWS S3 credentials not configured; pre-signed URLs will return mock URLs in dev.');
    }
  }

  async getUploadPresignedUrl(key: string, mimeType: string, expiresInSeconds = 300) {
    if (!this.client) {
      return {
        s3Key: key,
        uploadUrl: `https://${this.bucket}.s3.amazonaws.com/${key}?mock-presigned-put=true`,
      };
    }

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: mimeType,
    });
    const uploadUrl = await getSignedUrl(this.client, command, { expiresIn: expiresInSeconds });
    return { s3Key: key, uploadUrl };
  }

  async getDownloadPresignedUrl(key: string, expiresInSeconds = 300) {
    if (!this.client) {
      return {
        s3Key: key,
        downloadUrl: `https://${this.bucket}.s3.amazonaws.com/${key}?mock-presigned-get=true`,
      };
    }

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });
    const downloadUrl = await getSignedUrl(this.client, command, { expiresIn: expiresInSeconds });
    return { s3Key: key, downloadUrl };
  }
}

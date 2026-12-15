import { ConfigService } from '@nestjs/config';
export declare class S3Service {
    private readonly config;
    private readonly logger;
    private readonly client;
    private readonly bucket;
    constructor(config: ConfigService);
    getUploadPresignedUrl(key: string, mimeType: string, expiresInSeconds?: number): Promise<{
        s3Key: string;
        uploadUrl: string;
    }>;
    getDownloadPresignedUrl(key: string, expiresInSeconds?: number): Promise<{
        s3Key: string;
        downloadUrl: string;
    }>;
}

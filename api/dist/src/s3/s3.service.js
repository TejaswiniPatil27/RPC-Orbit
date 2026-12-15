"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var S3Service_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.S3Service = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const client_s3_1 = require("@aws-sdk/client-s3");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
let S3Service = S3Service_1 = class S3Service {
    config;
    logger = new common_1.Logger(S3Service_1.name);
    client;
    bucket;
    constructor(config) {
        this.config = config;
        const region = this.config.get('AWS_REGION') || 'ap-south-1';
        const accessKeyId = this.config.get('AWS_ACCESS_KEY_ID');
        const secretAccessKey = this.config.get('AWS_SECRET_ACCESS_KEY');
        this.bucket = this.config.get('AWS_S3_BUCKET') || 'rpc-orbit-documents';
        if (accessKeyId && secretAccessKey && !accessKeyId.startsWith('your_')) {
            this.client = new client_s3_1.S3Client({
                region,
                credentials: { accessKeyId, secretAccessKey },
            });
        }
        else {
            this.client = null;
            this.logger.warn('AWS S3 credentials not configured; pre-signed URLs will return mock URLs in dev.');
        }
    }
    async getUploadPresignedUrl(key, mimeType, expiresInSeconds = 300) {
        if (!this.client) {
            return {
                s3Key: key,
                uploadUrl: `https://${this.bucket}.s3.amazonaws.com/${key}?mock-presigned-put=true`,
            };
        }
        const command = new client_s3_1.PutObjectCommand({
            Bucket: this.bucket,
            Key: key,
            ContentType: mimeType,
        });
        const uploadUrl = await (0, s3_request_presigner_1.getSignedUrl)(this.client, command, { expiresIn: expiresInSeconds });
        return { s3Key: key, uploadUrl };
    }
    async getDownloadPresignedUrl(key, expiresInSeconds = 300) {
        if (!this.client) {
            return {
                s3Key: key,
                downloadUrl: `https://${this.bucket}.s3.amazonaws.com/${key}?mock-presigned-get=true`,
            };
        }
        const command = new client_s3_1.GetObjectCommand({
            Bucket: this.bucket,
            Key: key,
        });
        const downloadUrl = await (0, s3_request_presigner_1.getSignedUrl)(this.client, command, { expiresIn: expiresInSeconds });
        return { s3Key: key, downloadUrl };
    }
};
exports.S3Service = S3Service;
exports.S3Service = S3Service = S3Service_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], S3Service);
//# sourceMappingURL=s3.service.js.map
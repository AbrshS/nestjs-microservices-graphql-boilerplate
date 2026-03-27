import { Injectable, Logger, Inject } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { StorageService } from './storage.service';
import storageConfig from '../config/storage.config';
import { Readable } from 'stream';
import { StorageConfigException, StorageAccessDeniedException, StorageUnavailableException } from '@app/shared-exceptions';

@Injectable()
export class S3StorageService extends StorageService {
    private readonly client: S3Client;
    private readonly bucket: string;
    private readonly logger = new Logger(S3StorageService.name);

    constructor(
        @Inject(storageConfig.KEY)
        config: ConfigType<typeof storageConfig>,
    ) {
        super();
        this.bucket = config.s3.bucket;

        this.client = new S3Client({
            region: config.s3.region,
            endpoint: config.s3.endpoint,
            credentials: {
                accessKeyId: config.s3.accessKey!,
                secretAccessKey: config.s3.secretKey!,
            },
            forcePathStyle: config.s3.forcePathStyle,
        });
    }

    async uploadFile(file: Buffer | Readable, key: string, contentType: string): Promise<string> {
        const command = new PutObjectCommand({
            Bucket: this.bucket,
            Key: key,
            Body: file,
            ContentType: contentType,
        });

        try {
            await this.client.send(command);
            this.logger.debug(`File uploaded successfully: ${key}`);
            return key;
        } catch (error: any) {
            this.logger.error(`Error uploading file to S3: ${error.message}`);
            this.handleS3Error(error);
        }
    }

    async getSignedUrl(key: string): Promise<string> {
        const command = new GetObjectCommand({
            Bucket: this.bucket,
            Key: key,
        });

        try {
            return await getSignedUrl(this.client, command, { expiresIn: 3600 });
        } catch (error: any) {
            this.logger.error(`Error generating signed URL: ${error.message}`);
            this.handleS3Error(error);
        }
    }

    async deleteFile(key: string): Promise<void> {
        const command = new DeleteObjectCommand({
            Bucket: this.bucket,
            Key: key,
        });

        try {
            await this.client.send(command);
            this.logger.debug(`File deleted successfully: ${key}`);
        } catch (error: any) {
            this.logger.error(`Error deleting file from S3: ${error.message}`);
            this.handleS3Error(error);
        }
    }

    private handleS3Error(error: any): never {
        if (error.name === 'NoSuchBucket' || error.name === 'InvalidBucketName') {
            throw new StorageConfigException();
        }
        if (error.name === 'CredentialsError' || error.name === 'AccessDenied') {
            throw new StorageAccessDeniedException();
        }
        if (error.$metadata?.httpStatusCode === 503 || error.name === 'TimeoutError') {
            throw new StorageUnavailableException();
        }
        throw new StorageConfigException();
    }
}

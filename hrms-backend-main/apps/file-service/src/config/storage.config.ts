import { registerAs } from '@nestjs/config';

export default registerAs('storage', () => ({
    provider: process.env.STORAGE_PROVIDER || 's3',
    s3: {
        endpoint: process.env.S3_ENDPOINT,
        region: process.env.S3_REGION || 'us-east-1',
        bucket: process.env.S3_BUCKET || 'hrms-documents',
        accessKey: process.env.S3_ACCESS_KEY,
        secretKey: process.env.S3_SECRET_KEY,
        forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
    },
}));

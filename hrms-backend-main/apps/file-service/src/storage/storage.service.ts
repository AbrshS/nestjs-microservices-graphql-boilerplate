import { Readable } from 'stream';

export abstract class StorageService {
    abstract uploadFile(file: Buffer | Readable, key: string, contentType: string): Promise<string>;
    abstract getSignedUrl(key: string): Promise<string>;
    abstract deleteFile(key: string): Promise<void>;
}

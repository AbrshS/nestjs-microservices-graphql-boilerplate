import { Injectable, Logger } from '@nestjs/common';
import { StorageService } from '../storage/storage.service';
import { MetadataService } from '../metadata/metadata.service';
import { ExpiryService } from '../expiry/expiry.service';
import { AccessPolicyService } from '../access-policy/access-policy.service';
import { ICurrentUser } from '@app/shared/auth';
import { CreateDocumentDto } from '@app/shared/dto';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';
import { DocumentNotFoundException, DocumentAccessDeniedException } from '@app/shared-exceptions';

@Injectable()
export class DocumentService {
    private readonly logger = new Logger(DocumentService.name);

    constructor(
        private readonly storageService: StorageService,
        private readonly metadataService: MetadataService,
        private readonly expiryService: ExpiryService,
        private readonly accessPolicyService: AccessPolicyService,
    ) { }

    async uploadDocument(user: ICurrentUser, file: Buffer, dto: CreateDocumentDto): Promise<any> {
        this.logger.debug(`Uploading document for user ${user.id}`);

        const sanitizedFileName = this.sanitizeFileName(dto.fileName);
        const fileExtension = path.extname(sanitizedFileName);
        const key = `documents/${user.id}/${uuidv4()}${fileExtension}`;

        await this.storageService.uploadFile(file, key, dto.mimeType);

        const metadata = await this.metadataService.create({
            ...dto,
            fileName: sanitizedFileName,
            storageKey: key,
            ownerId: user.id,
        });

        if (dto.expiryDate) {
            await this.expiryService.trackExpiry(metadata.id, dto.expiryDate);
        }

        return metadata;
    }

    async getDocumentMetadata(user: ICurrentUser, id: string): Promise<any> {
        const metadata = await this.metadataService.findOne(id);
        if (!metadata) {
            throw new DocumentNotFoundException();
        }

        if (!(await this.accessPolicyService.canAccess(user, metadata))) {
            throw new DocumentAccessDeniedException();
        }

        return metadata;
    }

    async getDownloadUrl(user: ICurrentUser, id: string): Promise<string> {
        const metadata = await this.getDocumentMetadata(user, id);
        return await this.storageService.getSignedUrl(metadata.storageKey);
    }

    async deleteDocument(user: ICurrentUser, id: string): Promise<void> {
        const metadata = await this.getDocumentMetadata(user, id);

        if (!(await this.accessPolicyService.canModify(user, metadata))) {
            throw new DocumentAccessDeniedException();
        }

        await this.storageService.deleteFile(metadata.storageKey);
        await this.metadataService.delete(id);
    }

    private sanitizeFileName(fileName: string): string {
        return fileName
            .replace(/^.*[\\\/]/, '')
            .replace(/\s+/g, '_')
            .replace(/[^a-zA-Z0-9._-]/g, '');
    }
}

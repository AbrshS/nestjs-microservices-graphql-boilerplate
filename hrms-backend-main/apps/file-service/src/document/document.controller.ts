import {
    Controller,
    Post,
    Get,
    Delete,
    Param,
    ParseUUIDPipe,
    Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { I18nService } from 'nestjs-i18n';
import { DocumentService } from './document.service';
import { CurrentUser } from '@app/shared/auth';
import type { ICurrentUser } from '@app/shared/auth';
import { CreateDocumentDto } from '@app/shared/dto';
import { NoFileUploadedException } from '@app/shared-exceptions';

@Controller('documents')
export class DocumentController {
    constructor(
        private readonly documentService: DocumentService,
        private readonly i18n: I18nService,
    ) { }

    @Post()
    async upload(
        @CurrentUser() user: ICurrentUser,
        @Req() request: FastifyRequest,
    ) {
        const data = await (request as any).file();
        if (!data) {
            throw new NoFileUploadedException();
        }

        const buffer = await data.toBuffer();
        const body = request.body as Record<string, any>;

        const dto: CreateDocumentDto = {
            fileName: data.filename || 'untitled',
            mimeType: data.mimetype || 'application/octet-stream',
            size: buffer.length,
            description: body?.description,
            expiryDate: body?.expiryDate ? new Date(body.expiryDate) : undefined,
        };

        return await this.documentService.uploadDocument(user, buffer, dto);
    }

    @Get(':id')
    async getMetadata(
        @CurrentUser() user: ICurrentUser,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        return await this.documentService.getDocumentMetadata(user, id);
    }

    @Get(':id/download')
    async getDownloadUrl(
        @CurrentUser() user: ICurrentUser,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        const url = await this.documentService.getDownloadUrl(user, id);
        return { url };
    }

    @Delete(':id')
    async delete(
        @CurrentUser() user: ICurrentUser,
        @Param('id', ParseUUIDPipe) id: string,
        @Req() request: FastifyRequest,
    ) {
        const lang = (request.headers['accept-language'] as string)?.split(',')[0] || 'en';
        await this.documentService.deleteDocument(user, id);
        return { message: await this.i18n.translate('success.DOCUMENT_DELETED', { lang }) };
    }
}

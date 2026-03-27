import { Module } from '@nestjs/common';
import { DocumentController } from './document.controller';
import { DocumentService } from './document.service';
import { DocumentResolver } from './graphql/document.resolver';
import { StorageModule } from '../storage/storage.module';
import { MetadataModule } from '../metadata/metadata.module';
import { ExpiryModule } from '../expiry/expiry.module';
import { AccessPolicyModule } from '../access-policy/access-policy.module';

@Module({
    imports: [
        StorageModule,
        MetadataModule,
        ExpiryModule,
        AccessPolicyModule,
    ],
    controllers: [DocumentController],
    providers: [DocumentService, DocumentResolver],
})
export class DocumentModule { }

import { Module } from '@nestjs/common';
import { ExpiryService } from './expiry.service';
import { PrismaModule } from '../prisma.module';

@Module({
    imports: [PrismaModule],
    providers: [ExpiryService],
    exports: [ExpiryService],
})
export class ExpiryModule { }


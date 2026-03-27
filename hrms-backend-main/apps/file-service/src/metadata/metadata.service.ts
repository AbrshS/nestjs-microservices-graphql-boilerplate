import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class MetadataService {
    constructor(
        private readonly prisma: PrismaService,
    ) { }

    async create(data: any) {
        return await this.prisma.documentMetadata.create({
            data,
        });
    }

    async findOne(id: string) {
        return await this.prisma.documentMetadata.findUnique({
            where: { id },
        });
    }

    async update(id: string, data: any) {
        return await this.prisma.documentMetadata.update({
            where: { id },
            data,
        });
    }

    async delete(id: string): Promise<void> {
        await this.prisma.documentMetadata.delete({
            where: { id },
        });
    }

    async findByOwner(ownerId: string) {
        return await this.prisma.documentMetadata.findMany({
            where: { ownerId },
        });
    }
}

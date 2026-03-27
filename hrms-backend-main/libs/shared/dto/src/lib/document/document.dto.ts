import { IsString, IsOptional, IsDateString, IsNumber } from 'class-validator';

export class CreateDocumentDto {
    @IsString()
    fileName!: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsDateString()
    @IsOptional()
    expiryDate?: Date;

    @IsString()
    mimeType!: string;

    @IsNumber()
    size!: number;
}

export class DocumentResponseDto {
    id!: string;
    fileName!: string;
    mimeType!: string;
    size!: number;
    description?: string;
    expiryDate?: Date;
    status!: string;
    ownerId!: string;
    createdAt!: Date;
    updatedAt!: Date;
}

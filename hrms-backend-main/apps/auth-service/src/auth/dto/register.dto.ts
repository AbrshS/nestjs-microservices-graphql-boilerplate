import { IsEmail, IsString, MinLength, MaxLength, IsOptional, IsEnum, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '../../prisma-client';
import { USER, PASSWORD } from '../../common/constants';

export class RegisterDto {
  @ApiProperty({ description: 'User email address', example: 'john.doe@company.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ 
    description: 'User password', 
    minLength: PASSWORD.MIN_LENGTH,
    maxLength: PASSWORD.MAX_LENGTH,
    example: 'SecurePassword123!'
  })
  @IsString()
  @MinLength(PASSWORD.MIN_LENGTH)
  @MaxLength(PASSWORD.MAX_LENGTH)
  password!: string;

  @ApiProperty({ 
    description: 'User first name',
    minLength: USER.NAME_MIN_LENGTH,
    maxLength: USER.NAME_MAX_LENGTH,
    example: 'John'
  })
  @IsString()
  @MinLength(USER.NAME_MIN_LENGTH)
  @MaxLength(USER.NAME_MAX_LENGTH)
  firstName!: string;

  @ApiProperty({ 
    description: 'User last name',
    minLength: USER.NAME_MIN_LENGTH,
    maxLength: USER.NAME_MAX_LENGTH,
    example: 'Doe'
  })
  @IsString()
  @MinLength(USER.NAME_MIN_LENGTH)
  @MaxLength(USER.NAME_MAX_LENGTH)
  lastName!: string;

  @ApiProperty({ 
    description: 'Company ID (tenant identifier)',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @IsUUID()
  companyId!: string;

  @ApiPropertyOptional({ 
    description: 'User phone number',
    maxLength: USER.PHONE_MAX_LENGTH,
    example: '+1234567890'
  })
  @IsOptional()
  @IsString()
  @MaxLength(USER.PHONE_MAX_LENGTH)
  phoneNumber?: string;

  @ApiPropertyOptional({ 
    description: 'User role',
    enum: UserRole,
    example: 'user'
  })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
import { Expose, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { UserRole, UserStatus } from '../../prisma-client';

export class UserResponseDto {
  @ApiProperty({ description: 'User unique identifier' })
  @Expose()
  id!: string;

  @ApiProperty({ description: 'User email address' })
  @Expose()
  email!: string;

  @ApiProperty({ description: 'User first name' })
  @Expose()
  firstName!: string;

  @ApiProperty({ description: 'User last name' })
  @Expose()
  lastName!: string;

  @ApiProperty({ description: 'User role', enum: UserRole })
  @Expose()
  role!: UserRole;

  @ApiProperty({ description: 'User account status', enum: UserStatus })
  @Expose()
  status!: UserStatus;

  @ApiProperty({ description: 'Company/Tenant ID' })
  @Expose()
  companyId!: string;

  @ApiProperty({ description: 'User phone number', required: false })
  @Expose()
  phoneNumber?: string;

  @ApiProperty({ description: 'Email verification status' })
  @Expose()
  isEmailVerified!: boolean;

  @ApiProperty({ description: 'Last login timestamp', required: false })
  @Expose()
  lastLoginAt?: Date;

  @ApiProperty({ description: 'Account creation timestamp' })
  @Expose()
  createdAt!: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  @Expose()
  updatedAt!: Date;

  @ApiProperty({ description: 'User full name' })
  @Expose()
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }
}

export class AuthResponseDto {
  @ApiProperty({ description: 'User information', type: UserResponseDto })
  @Expose()
  @Type(() => UserResponseDto)
  user!: UserResponseDto;

  @ApiProperty({ description: 'JWT access token' })
  @Expose()
  accessToken!: string;

  @ApiProperty({ description: 'JWT refresh token' })
  @Expose()
  refreshToken!: string;

  @ApiProperty({ description: 'Token expiration time in seconds' })
  @Expose()
  expiresIn!: number;

  @ApiProperty({ description: 'Optional success message', required: false })
  @Expose()
  message?: string;

  @ApiProperty({ description: 'Indicates if 2FA is required for login', required: false })
  @Expose()
  requires2FA?: boolean;
}
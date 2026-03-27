import { IsString, Length, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class Enable2FADto {
  @ApiProperty({ description: '6-digit TOTP code from authenticator app' })
  @IsString()
  @Length(6, 6)
  token!: string;
}

export class Verify2FADto {
  @ApiProperty({ description: '6-digit TOTP code or 8-character backup code' })
  @IsString()
  token!: string;
}

export class LoginWith2FADto {
  @ApiProperty({ description: 'Email address' })
  @IsString()
  email!: string;

  @ApiProperty({ description: 'Password' })
  @IsString()
  password!: string;

  @ApiProperty({ description: '6-digit TOTP code or backup code', required: false })
  @IsOptional()
  @IsString()
  twoFactorCode?: string;
}

export class TwoFASetupResponseDto {
  @ApiProperty({ description: 'Base32 encoded secret for manual entry' })
  secret!: string;

  @ApiProperty({ description: 'QR code data URL for easy setup' })
  qrCodeUrl!: string;

  @ApiProperty({ description: 'Backup codes for account recovery', type: [String] })
  backupCodes!: string[];
}

export class BackupCodesResponseDto {
  @ApiProperty({ description: 'New backup codes', type: [String] })
  backupCodes!: string[];
}
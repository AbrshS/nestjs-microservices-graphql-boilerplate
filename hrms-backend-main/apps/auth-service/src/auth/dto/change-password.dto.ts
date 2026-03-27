import { IsString, MinLength, MaxLength } from 'class-validator';
import { PASSWORD } from '../../common/constants';

export class ChangePasswordDto {
  @IsString()
  currentPassword!: string;

  @IsString()
  @MinLength(PASSWORD.MIN_LENGTH)
  @MaxLength(PASSWORD.MAX_LENGTH)
  newPassword!: string;
}
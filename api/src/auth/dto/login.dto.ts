import { IsString, MinLength, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'surekha.kotagi@rpc.com', description: 'Login email (employeename@rpc.com) or Employee ID (EMP-004)' })
  @IsString()
  identifier: string;

  @ApiProperty({ example: 'RpcOrbit@2026' })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  fcmToken?: string;
}

export class SetPasswordDto {
  @ApiProperty({ example: 'NewStrongPass@2026' })
  @IsString()
  @MinLength(6)
  newPassword: string;

  @ApiProperty({ example: 'NewStrongPass@2026' })
  @IsString()
  @MinLength(6)
  confirmPassword: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  currentPassword: string;

  @ApiProperty()
  @IsString()
  @MinLength(6)
  newPassword: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MinLength(6)
  confirmPassword?: string;
}

export class RegisterFcmTokenDto {
  @ApiProperty()
  @IsString()
  fcmToken: string;
}

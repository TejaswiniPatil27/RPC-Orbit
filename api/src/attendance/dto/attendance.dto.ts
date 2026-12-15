import { IsEnum, IsNumber, IsOptional, IsString, IsBoolean, IsDateString, IsInt } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PunchMode } from '@prisma/client';

export class PunchInDto {
  @ApiProperty({ enum: [PunchMode.GEOFENCE, PunchMode.LIVE_WFH] })
  @IsEnum(PunchMode)
  mode: PunchMode;

  @ApiProperty({ example: 19.0760 })
  @IsNumber()
  latitude: number;

  @ApiProperty({ example: 72.8777 })
  @IsNumber()
  longitude: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  geofenceId?: string;
}

export class PunchOutDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  longitude?: number;
}

export class SubmitDailyWorkStatusDto {
  @ApiProperty({ example: 'Completed society audit review and filed compliance checklist.' })
  @IsString()
  summary: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  tasksCompleted?: string;
}

export class CreateGeofenceDto {
  @IsString() name: string;
  @IsOptional() @IsString() address?: string;
  @IsNumber() latitude: number;
  @IsNumber() longitude: number;
  @IsOptional() @IsInt() radiusMeters?: number;
  @IsOptional() @IsBoolean() isOffice?: boolean;
}

export class UpdateGeofenceDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsNumber() latitude?: number;
  @IsOptional() @IsNumber() longitude?: number;
  @IsOptional() @IsInt() radiusMeters?: number;
  @IsOptional() @IsBoolean() isOffice?: boolean;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class RequestCorrectionDto {
  @IsDateString() date: string;
  @IsOptional() @IsDateString() requestedPunchIn?: string;
  @IsOptional() @IsDateString() requestedPunchOut?: string;
  @IsString() reason: string;
}

export class RequestWfhDto {
  @IsDateString() date: string;
  @IsString() reason: string;
}

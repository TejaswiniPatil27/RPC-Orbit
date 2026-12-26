import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { QueryStatus } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateQueryDto {
  @ApiProperty({ description: 'Target department ID' })
  @IsUUID()
  @IsNotEmpty()
  departmentId: string;

  @ApiProperty({ description: 'Query description entered by employee' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  description: string;
}

export class ResolveQueryDto {
  @ApiPropertyOptional({ enum: QueryStatus, default: QueryStatus.RESOLVED })
  @IsOptional()
  @IsEnum(QueryStatus)
  status?: QueryStatus;

  @ApiPropertyOptional({ description: 'Resolution note or remarks' })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  resolutionNote?: string;
}

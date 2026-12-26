import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { QueryStatus } from '@prisma/client';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { CreateQueryDto, ResolveQueryDto } from './dto/query.dto';
import { QueriesService } from './queries.service';

@ApiTags('Queries')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('queries')
export class QueriesController {
  constructor(private readonly queriesService: QueriesService) {}

  @Post()
  create(@Body() dto: CreateQueryDto, @CurrentUser() user: AuthUser) {
    return this.queriesService.create(dto, user.id);
  }

  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: QueryStatus,
    @Query('departmentId') departmentId?: string,
    @Query('search') search?: string,
    @Query('scope') scope?: 'mine' | 'department' | 'all',
  ) {
    return this.queriesService.findAll(user, {
      status,
      departmentId,
      search,
      scope,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.queriesService.findOne(id, user);
  }

  @Patch(':id/resolve')
  resolve(
    @Param('id') id: string,
    @Body() dto: ResolveQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.queriesService.resolve(id, dto, user);
  }
}

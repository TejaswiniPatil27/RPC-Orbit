import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TaskStatus } from '@prisma/client';
import { TasksService } from './tasks.service';
import { CreateTaskDto, UpdateTaskDto, UpdateTaskProgressDto } from './dto/task.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';

@ApiTags('Tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('assignees')
  getAssignees() {
    return this.tasksService.getAssignees();
  }

  @Post()
  create(@Body() dto: CreateTaskDto, @CurrentUser() user: AuthUser) {
    return this.tasksService.create(dto, user.id);
  }

  @Get()
  findAll(
    @Query('assigneeId') assigneeId?: string,
    @Query('departmentId') departmentId?: string,
    @Query('status') status?: TaskStatus,
  ) {
    return this.tasksService.findAll({ assigneeId, departmentId, status });
  }

  @Get('my')
  findMine(@CurrentUser() user: AuthUser) {
    return this.tasksService.findAll({ assigneeId: user.id });
  }

  @Get('summary')
  getSummary(
    @CurrentUser() user: AuthUser,
    @Query('scope') scope?: 'my' | 'all',
    @Query('date') date?: string,
    @Query('tzOffsetMinutes') tzOffsetMinutes?: string,
  ) {
    const parsedOffset = tzOffsetMinutes !== undefined ? Number(tzOffsetMinutes) : undefined;
    return this.tasksService.getSummary({
      userId: user.id,
      scope: scope === 'all' ? 'all' : 'my',
      date,
      tzOffsetMinutes: Number.isFinite(parsedOffset) ? parsedOffset : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.tasksService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTaskDto, @CurrentUser() user: AuthUser) {
    return this.tasksService.update(id, dto, user.id);
  }

  @Post(':id/progress')
  updateProgress(
    @Param('id') id: string,
    @Body() dto: UpdateTaskProgressDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tasksService.updateProgress(id, dto, user.id);
  }

  @Get(':id/history')
  getHistory(@Param('id') id: string) {
    return this.tasksService.getHistory(id);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: TaskStatus,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tasksService.updateProgress(id, { status }, user.id);
  }

  @Post(':id/comments')
  addComment(
    @Param('id') id: string,
    @Body('content') content: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tasksService.addComment(id, user.id, content);
  }
}

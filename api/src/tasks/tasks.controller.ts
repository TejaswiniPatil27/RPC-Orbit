import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TaskPriority, TaskStatus } from '@prisma/client';
import { TasksService } from './tasks.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';

@ApiTags('Tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  create(
    @Body()
    body: {
      title: string;
      description?: string;
      priority?: TaskPriority;
      dueDate?: string;
      assigneeId?: string;
      departmentId?: string;
    },
    @CurrentUser() user: AuthUser,
  ) {
    return this.tasksService.create(body, user.id);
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

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body('status') status: TaskStatus) {
    return this.tasksService.updateStatus(id, status);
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

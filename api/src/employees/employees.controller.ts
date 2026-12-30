import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { EmploymentStatus, UserRole } from '@prisma/client';
import { EmployeesService } from './employees.service';
import { SaveEmployeeDto, UpdateEmployeeDto, ExitEmployeeDto } from './dto/employee.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';

@ApiTags('Employees')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Post()
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT)
  save(@Body() dto: SaveEmployeeDto, @CurrentUser() user: AuthUser) {
    return this.employeesService.saveEmployee(dto, user.id);
  }

  @Get()
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN_HR,
    UserRole.MANAGEMENT,
    UserRole.ACCOUNTS,
    UserRole.LEGAL,
    UserRole.COMPLIANCE,
  )
  findAll(
    @Query('search') search?: string,
    @Query('departmentId') departmentId?: string,
    @Query('status') status?: EmploymentStatus,
  ) {
    return this.employeesService.findAll({ search, departmentId, status });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.employeesService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT)
  update(@Param('id') id: string, @Body() dto: UpdateEmployeeDto, @CurrentUser() user: AuthUser) {
    return this.employeesService.update(id, dto, user.id);
  }

  @Post(':id/exit')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT)
  processExit(@Param('id') id: string, @Body() dto: ExitEmployeeDto, @CurrentUser() user: AuthUser) {
    return this.employeesService.processExit(id, dto, user.id);
  }
}

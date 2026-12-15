import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DocumentCategory, UserRole } from '@prisma/client';
import { DocumentsService } from './documents.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';

@ApiTags('Documents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('presign-upload')
  getUploadUrl(@Body() body: { fileName: string; mimeType: string; folder?: string }) {
    return this.documentsService.getUploadUrl(body.fileName, body.mimeType, body.folder);
  }

  @Post()
  createRecord(
    @Body()
    body: {
      title: string;
      category: DocumentCategory;
      s3Key: string;
      mimeType: string;
      sizeBytes: number;
      employeeId?: string;
      departmentId?: string;
      allowedRoles?: UserRole[];
    },
    @CurrentUser() user: AuthUser,
  ) {
    return this.documentsService.createRecord(body, user.id);
  }

  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query('category') category?: DocumentCategory) {
    return this.documentsService.findAll(user, category);
  }

  @Get(':id/download-url')
  getDownloadUrl(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.documentsService.getDownloadUrl(id, user);
  }
}

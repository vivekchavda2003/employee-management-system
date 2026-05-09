import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { AdminService } from './admin.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { PaginateQueryDto } from './dto/paginate-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('Admin')
@ApiBearerAuth()                        
@UseGuards(JwtAuthGuard, RolesGuard)    
@Controller('admins')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post()
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a new admin [SUPER_ADMIN only]' })
  @ApiResponse({ status: 201, description: 'Admin created successfully' })
  @ApiResponse({ status: 409, description: 'Email already in use' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  create(@Body() dto: CreateAdminDto) {
    return this.adminService.create(dto);
  }

  @Get()
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get all admins with pagination [SUPER_ADMIN only]' })
  @ApiResponse({ status: 200, description: 'List of admins' })
  findAll(@Query() query: PaginateQueryDto) {
    return this.adminService.findAll(query.page, query.limit);
  }

 @Get(':id')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Get admin by ID [Self or SUPER_ADMIN]' })
  @ApiResponse({ status: 200, description: 'Admin found' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  findOne(@Param('id') id: string, @Request() req) {
    if (req.user.role === Role.ADMIN && req.user.userId !== id) {
      throw new Error('Access denied');
    }
    return this.adminService.findById(id);
  }

  @Patch(':id')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Update admin by ID [Self or SUPER_ADMIN]' })
  @ApiResponse({ status: 200, description: 'Admin updated' })
  @ApiResponse({ status: 403, description: 'Forbidden — not self or SUPER_ADMIN' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAdminDto,
    @Request() req,
  ) {
    return this.adminService.update(id, dto, req.user.userId, req.user.role);
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Soft delete admin by ID [SUPER_ADMIN only]' })
  @ApiResponse({ status: 200, description: 'Admin deleted' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  remove(@Param('id') id: string) {
    return this.adminService.remove(id);
  }
}
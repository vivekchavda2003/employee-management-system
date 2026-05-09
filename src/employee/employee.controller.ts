import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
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
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { EmployeeService } from './employee.service';

import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { EmployeeQueryDto } from './dto/employee-query.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@ApiTags('Employees')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('employees')
export class EmployeeController {
  constructor(private readonly employeeService: EmployeeService) {}

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({
    summary: 'Create Employee',
    description:
      'Creates a new employee. Accessible only by SUPER_ADMIN and ADMIN.',
  })
  @ApiBody({
    type: CreateEmployeeDto,
    description: 'Employee creation payload',
  })
  @ApiResponse({
    status: 201,
    description: 'Employee created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden',
  })
  @ApiResponse({
    status: 409,
    description: 'Email already exists',
  })
  create(@Body() dto: CreateEmployeeDto) {
    return this.employeeService.create(dto);
  }


  @Get()
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({
    summary: 'Get All Employees',
    description:
      'Returns paginated employees list with optional filters.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    example: 10,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    example: 'john',
  })
  @ApiQuery({
    name: 'department',
    required: false,
    example: 'Engineering',
  })
  @ApiResponse({
    status: 200,
    description: 'Employees fetched successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden',
  })
  findAll(@Query() query: EmployeeQueryDto) {
    return this.employeeService.findAll(query);
  }

  @Get(':id')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.EMPLOYEE)
  @ApiOperation({
    summary: 'Get Employee By ID',
    description:
      'SUPER_ADMIN and ADMIN can access any employee. EMPLOYEE can access only self.',
  })
  @ApiParam({
    name: 'id',
    description: 'Employee MongoDB ObjectId',
    example: '665c9d9f2f8c3f0012345678',
  })
  @ApiResponse({
    status: 200,
    description: 'Employee found',
  })
  @ApiResponse({
    status: 403,
    description: 'Access denied',
  })
  @ApiResponse({
    status: 404,
    description: 'Employee not found',
  })
  findOne(@Param('id') id: string, @Request() req) {
    const isSelf = req.user.userId === id;

    const isAdmin =
      req.user.role === Role.ADMIN ||
      req.user.role === Role.SUPER_ADMIN;

    if (!isSelf && !isAdmin) {
      throw new ForbiddenException(
        'You can only view your own profile',
      );
    }

    return this.employeeService.findById(id);
  }

  @Patch(':id')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.EMPLOYEE)
  @ApiOperation({
    summary: 'Update Employee',
    description:
      'SUPER_ADMIN and ADMIN can update any employee. EMPLOYEE can update only self.',
  })
  @ApiParam({
    name: 'id',
    description: 'Employee MongoDB ObjectId',
    example: '665c9d9f2f8c3f0012345678',
  })
  @ApiBody({
    type: UpdateEmployeeDto,
  })
  @ApiResponse({
    status: 200,
    description: 'Employee updated successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden',
  })
  @ApiResponse({
    status: 404,
    description: 'Employee not found',
  })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateEmployeeDto,
    @Request() req,
  ) {
    return this.employeeService.update(
      id,
      dto,
      req.user.userId,
      req.user.role,
    );
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({
    summary: 'Delete Employee',
    description:
      'Soft deletes an employee. Accessible only by SUPER_ADMIN and ADMIN.',
  })
  @ApiParam({
    name: 'id',
    description: 'Employee MongoDB ObjectId',
    example: '665c9d9f2f8c3f0012345678',
  })
  @ApiResponse({
    status: 200,
    description: 'Employee deleted successfully',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden',
  })
  @ApiResponse({
    status: 404,
    description: 'Employee not found',
  })
  remove(@Param('id') id: string) {
    return this.employeeService.remove(id);
  }
}
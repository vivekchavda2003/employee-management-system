import { Controller, Get, Patch, Post, Query, Res, UseGuards , Request } from '@nestjs/common';
import { AttendanceService } from './attendance.service';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { AttendanceFilterDto } from './dto/create-attendance.dto';
import { Request as Req, Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';


@Controller('attendance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('Attendance')
export class AttendanceController {

  constructor(
    private readonly attendanceService :  AttendanceService
  ){
    
  }

  @Post('punch-in')
    @ApiOperation({ summary: 'Create a new punch in entry' })
    @ApiResponse({ status: 201, description: 'punch in entry created' })
  @Roles(Role.EMPLOYEE)
  punchIn(@Request() req: Req & {user : {userId:string}}) {
    console.log(req.user)
    return this.attendanceService.punchIn(req.user.userId);

  }

  @Patch('punch-out')
    @ApiOperation({ summary: 'Create a new punch out entry' })
    @ApiResponse({ status: 201, description: 'punch out entry created' })
  @Roles(Role.EMPLOYEE)
  punchOut(@Request() req: Req & {user : {userId:string}}) {
    return this.attendanceService.punchOut(req.user.userId);
  }

  @Get()
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  getRecords(@Query() filter: AttendanceFilterDto) {
    return this.attendanceService.getRecords(filter);
  }

  @Get('report/download')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  async downloadReport(
    @Query() filter: AttendanceFilterDto,
    @Query('format') format: 'csv' | 'pdf' = 'csv',
    @Res() res: Response,
  ) {
    const data = await this.attendanceService.generateReport(filter, format);

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=report.csv');
      return res.send(data);
    } else {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename=report.pdf');
      return res.send(data);
    }
  }
}
import { IsDateString, IsIn, IsMongoId, IsOptional } from "class-validator";

export class PunchInDto {
  @IsMongoId()
  employeeId: string;
}

export class AttendanceFilterDto {
  @IsOptional() @IsMongoId() employeeId?: string;
  @IsOptional() @IsDateString() startDate?: string;
  @IsOptional() @IsDateString() endDate?: string;
  @IsOptional() @IsIn(['csv', 'pdf']) format?: string;
}
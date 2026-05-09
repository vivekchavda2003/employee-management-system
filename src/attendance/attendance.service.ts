import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common"
import { InjectModel } from "@nestjs/mongoose";
import { Model, QueryFilter } from "mongoose";
import { Attendance } from "./schema/attendance.schema";
import { AttendanceFilterDto } from "./dto/create-attendance.dto";

@Injectable()
export class AttendanceService {
  constructor(
    @InjectModel('Attendance') private attendanceModel: Model<Attendance>,
  ) {}

  async punchIn(employeeId: string) {
    const open = await this.attendanceModel.findOne({
      employee: employeeId,
      punchOut: null,
    });
    if (open) throw new BadRequestException('Already punched in');
    return this.attendanceModel.create({ employee: employeeId, punchIn: new Date() });
  }

  async punchOut(employeeId: string) {
    const record = await this.attendanceModel.findOne({
      employee: employeeId,
      punchOut: null,
    });
    if (!record) throw new NotFoundException('No active punch-in found');
    record.punchOut = new Date();
    return record.save();
  }

  async getRecords(filter: AttendanceFilterDto) : Promise<Attendance[]>{
    const query: QueryFilter<Attendance> = {};
    if (filter.employeeId) query.employee = filter.employeeId;
    if (filter.startDate || filter.endDate) {
      query.punchIn = {};
      if (filter.startDate) query.punchIn.$gte = new Date(filter.startDate);
      if (filter.endDate) query.punchIn.$lte = new Date(filter.endDate);
    }
    return this.attendanceModel.find(query).populate('employee', 'name email');
  }

  async generateReport(filter: AttendanceFilterDto, format: 'csv' | 'pdf' = 'csv') {
    const records = await this.getRecords(filter);
    if (!records.length) throw new NotFoundException('No data for given filters');

    if (format === 'csv') return this.generateCSV(records);
    return this.generatePDF(records);
  }

  private generateCSV(records: any[]): string {
    const header = 'Employee Name,Email,Punch In,Punch Out,Duration (hrs)\n';
    const rows = records.map(r => {
      const duration = r.punchOut
        ? ((r.punchOut - r.punchIn) / (60 * 60 * 1000)).toFixed(2)
        : 'Active';
      return `${r.employee.name},${r.employee.email},${r.punchIn.toISOString()},${r.punchOut?.toISOString() || 'N/A'},${duration}`;
    });
    return header + rows.join('\n');
  }

  private generatePDF(records: any[]): Buffer {
    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument();
    const buffers: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => buffers.push(chunk));
    doc.fontSize(16).text('Attendance Report', { align: 'center' });
    records.forEach(r => {
      doc.fontSize(10).text(
        `${r.employee.name} | In: ${r.punchIn.toISOString()} | Out: ${r.punchOut?.toISOString() || 'Active'}`
      );
    });
    doc.end();
    return Buffer.concat(buffers);
  }
}
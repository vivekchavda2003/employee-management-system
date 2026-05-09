import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, QueryFilter } from 'mongoose';
import * as bcrypt from 'bcrypt';

import { Employee } from './schema/employee.schema';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { EmployeeQueryDto } from './dto/employee-query.dto';
import { RedisService } from '../redis/redis.service';
import { Role } from '../common/enums/role.enum';

@Injectable()
export class EmployeeService {
  constructor(
    @InjectModel('Employee') private employeeModel: Model<Employee>,
    private redisService: RedisService,
  ) {}

  // ─── Create ───────────────────────────────────────────────
  async create(dto: CreateEmployeeDto): Promise<Partial<Employee>> {
    const exists = await this.employeeModel.findOne({ email: dto.email });
    if (exists) throw new ConflictException('Email already in use');

    const hashed = await bcrypt.hash(dto.password, 10);
    const employee = await this.employeeModel.create({
      ...dto,
      password: hashed,
    });

    await this.redisService.flushPattern('employees:page:*');

    const result : Partial<Employee> = employee.toObject();
    delete result.password;
    return result;
  }

  // ─── Find All (paginated + department filter) ─────────────
  async findAll(query: EmployeeQueryDto) {
    const { page = 1, limit = 10, department } = query;
    const cacheKey = `employees:page:${page}:limit:${limit}:dept:${department || 'all'}`;

    const cached = await this.redisService.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const filter: QueryFilter<Employee> = { isDeleted: false };
    if (department) filter.department = department;

    const [data, total] = await Promise.all([
      this.employeeModel
        .find(filter)
        .select('-password')
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.employeeModel.countDocuments(filter),
    ]);

    const result = {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };

    await this.redisService.set(cacheKey, JSON.stringify(result), 120);
    return result;
  }

  // ─── Find One ─────────────────────────────────────────────
  async findById(id: string): Promise<Employee> {
    const cacheKey = `employee:${id}`;
    const cached = await this.redisService.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const employee = await this.employeeModel
      .findOne({ _id: id, isDeleted: false })
      .select('-password')
      .lean();

    if (!employee) throw new NotFoundException('Employee not found');

    await this.redisService.set(cacheKey, JSON.stringify(employee), 300);
    return employee as Employee;
  }

  // ─── Update ───────────────────────────────────────────────
  async update(
    id: string,
    dto: UpdateEmployeeDto,
    requesterId: string,
    requesterRole: Role,
  ): Promise<Employee> {
    // Admin/Super Admin OR self can update
    const isSelf = requesterId === id;
    const isAdmin =
      requesterRole === Role.ADMIN || requesterRole === Role.SUPER_ADMIN;

    if (!isSelf && !isAdmin) {
      throw new ForbiddenException('You can only update your own profile');
    }

    if (dto.password) {
      dto.password = await bcrypt.hash(dto.password, 10);
    }

    const updated = await this.employeeModel
      .findOneAndUpdate(
        { _id: id, isDeleted: false },
        { $set: dto },
        { new: true },
      )
      .select('-password')
      .lean();

    if (!updated) throw new NotFoundException('Employee not found');

    // Invalidate caches
    await this.redisService.del(`employee:${id}`);
    await this.redisService.flushPattern('employees:page:*');

    return updated as Employee;
  }

  // ─── Soft Delete ──────────────────────────────────────────
  async remove(id: string): Promise<{ message: string }> {
    const employee = await this.employeeModel.findOne({
      _id: id,
      isDeleted: false,
    });
    if (!employee) throw new NotFoundException('Employee not found');

    await this.employeeModel.findByIdAndUpdate(id, { isDeleted: true });

    await this.redisService.del(`employee:${id}`);
    await this.redisService.flushPattern('employees:page:*');

    return { message: 'Employee deleted successfully' };
  }
}
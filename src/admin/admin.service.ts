import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';

import { Admin } from './schemas/admin.schema';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { RedisService } from '../redis/redis.service';
import { Role } from '../common/enums/role.enum';

@Injectable()
export class AdminService {
  constructor(
    @InjectModel('Admin') private adminModel: Model<Admin>,
    private redisService: RedisService,
  ) {}

  // ─── Create ───────────────────────────────────────────────
  async create(dto: CreateAdminDto): Promise<Admin> {
    const exists = await this.adminModel.findOne({ email: dto.email });
    if (exists) throw new ConflictException('Email already in use');

    const hashed = await bcrypt.hash(dto.password, 10);
    const admin = await this.adminModel.create({ ...dto, password: hashed });

    // Invalidate list cache
    await this.redisService.flushPattern('admins:page:*');

    return admin;
  }

  // ─── Find All (paginated) ─────────────────────────────────
  async findAll(page = 1, limit = 10) {
    const cacheKey = `admins:page:${page}:limit:${limit}`;
    const cached = await this.redisService.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const [data, total] = await Promise.all([
      this.adminModel
        .find({ isDeleted: false })
        .select('-password')
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.adminModel.countDocuments({ isDeleted: false }),
    ]);

    const result = { data, total, page, limit, totalPages: Math.ceil(total / limit) };
    await this.redisService.set(cacheKey, JSON.stringify(result), 120);
    return result;
  }

  // ─── Find One ─────────────────────────────────────────────
  async findById(id: string): Promise<Admin> {
    const cacheKey = `admin:${id}`;
    const cached = await this.redisService.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const admin = await this.adminModel
      .findOne({ _id: id, isDeleted: false })
      .select('-password')
      .lean();

    if (!admin) throw new NotFoundException('Admin not found');

    await this.redisService.set(cacheKey, JSON.stringify(admin), 300);
    return admin as Admin;
  }

  // ─── Update ───────────────────────────────────────────────
  async update(
    id: string,
    dto: UpdateAdminDto,
    requesterId: string,
    requesterRole: Role,
  ): Promise<Admin> {
    // Only self OR Super Admin can update
    if (requesterId !== id && requesterRole !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('You can only update your own profile');
    }

    if (dto.password) {
      dto.password = await bcrypt.hash(dto.password, 10);
    }

    const updated = await this.adminModel
      .findOneAndUpdate(
        { _id: id, isDeleted: false },
        { $set: dto },
        { new: true },
      )
      .select('-password')
      .lean();

    if (!updated) throw new NotFoundException('Admin not found');

    // Invalidate caches
    await this.redisService.del(`admin:${id}`);
    await this.redisService.flushPattern('admins:page:*');

    return updated as Admin;
  }

  // ─── Soft Delete ──────────────────────────────────────────
  async remove(id: string): Promise<{ message: string }> {
    const admin = await this.adminModel.findOne({ _id: id, isDeleted: false });
    if (!admin) throw new NotFoundException('Admin not found');

    await this.adminModel.findByIdAndUpdate(id, { isDeleted: true });

    // Invalidate caches
    await this.redisService.del(`admin:${id}`);
    await this.redisService.flushPattern('admins:page:*');

    return { message: 'Admin deleted successfully' };
  }
}
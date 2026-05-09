import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { Admin } from '../admin/schemas/admin.schema';
import { Role } from '../common/enums/role.enum';
import { Employee } from 'src/employee/schema/employee.schema';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel('Admin') private adminModel: Model<Admin>,
    @InjectModel('Employee') private employeeModel: Model<Employee>,
    private jwtService: JwtService,
  ) {}

  async login(email: string, password: string, type: Role) {
    let user: Admin | Employee | null;
    let role: Role;

    if (type === Role.ADMIN || type === Role.SUPER_ADMIN) {
      user = await this.adminModel.findOne({ email, isDeleted: false }) as Admin;
      if (!user) throw new UnauthorizedException('Invalid credentials');
      role = user.role; 
    } else {
      user = await this.employeeModel.findOne({ email, isDeleted: false }) as Employee;
      if (!user) throw new UnauthorizedException('Invalid credentials');
      role = Role.EMPLOYEE;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    const payload = {
      sub: user._id.toString(),
      email: user.email,
      role,
      type,  // helps distinguish admin vs employee in guards
    };

    return {
      access_token: this.jwtService.sign(payload),
      role,
      name: user.name,
    };
  }
}
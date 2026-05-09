import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

import { RedisModule } from './redis/redis.module';
import { AuthModule } from './auth/auth.module';
import { AdminModule } from './admin/admin.module';
import { EmployeeModule } from './employee/employee.module';
import { AttendanceModule } from './attendance/attendance.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://localhost:27017/ems'),

    RedisModule,     
    AuthModule,
    AdminModule,
    EmployeeModule,
    AttendanceModule,
  ],
})
export class AppModule {}
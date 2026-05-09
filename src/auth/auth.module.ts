import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';

import { AdminSchema } from '../admin/schemas/admin.schema';
import { EmployeeSchema } from '../employee/schema/employee.schema';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),

    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (config: ConfigService) => { 
        const secret = config.get<string>('JWT_SECRET');
        if (!secret) throw new Error('JWT_SECRET not defined');

        return {
          secret,                      
          signOptions: {
            expiresIn: 86400,
          },
        };
      },
      inject: [ConfigService],
    }),

    MongooseModule.forFeature([
      { name: 'Admin', schema: AdminSchema },
      { name: 'Employee', schema: EmployeeSchema },
    ]),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
  exports: [JwtModule, PassportModule],
})
export class AuthModule {}